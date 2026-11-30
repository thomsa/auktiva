import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import useSWR, { useSWRConfig } from "swr";
import { useTranslations } from "next-intl";
import { getMessages, Locale } from "@/i18n";
import { fetcher } from "@/lib/fetcher";
import * as auctionService from "@/lib/services/auction.service";
import { getAuctionChannelKey } from "@/lib/services/realtime-channel.service";
import type { ItemListItem as AuctionItem } from "@/lib/services/item.service";
import type { CurrencyDisplayProfile } from "@/lib/currency-display";
import {
  Channels,
  Events,
  useAuctionChannelKey,
  useEvent,
  useOnChannelChange,
  useOnRealtimeReconnect,
  usePrivateAuctionChannel,
  useRealtimeStatus,
} from "@/hooks/realtime";
import type { BidNewEvent } from "@/lib/realtime/events";
import { applyBidNewEventToAuctionItems } from "@/lib/realtime/auction-bid-merge";
import { resolveAuctionPageRefresh } from "@/lib/realtime/fallback";
import { auctionDetailsKey } from "@/lib/auction-page-state";
import { POLLING_INTERVALS } from "@/hooks/ui";
import { withAuth } from "@/lib/auth/withAuth";
import { canAutoJoin } from "@/utils/auction-helpers";
import { AuctionAccessLost } from "@/components/auction";
import { SeasonGarland } from "@/components/seasonal";
import { TvControls } from "@/components/tv/TvControls";
import { TvGrid } from "@/components/tv/TvGrid";
import { TvHeader } from "@/components/tv/TvHeader";
import type { ResolveCurrencyByCode } from "@/components/tv/TotalBidsSoFar";
import {
  latestBidTime,
  orderTvLots,
  sessionNewBidItemId,
} from "@/components/tv/tv-order";
import { useDocumentVisible } from "@/components/tv/useDocumentVisible";
import { useIdle } from "@/components/tv/useIdle";
import { useWakeLock } from "@/components/tv/useWakeLock";

interface TvAuctionDetails {
  auction: { id: string; name: string; endDate: string | null };
  items: AuctionItem[];
}

interface AuctionCurrencyProfile extends CurrencyDisplayProfile {
  id: string;
  code: string;
}

interface AuctionCurrencyContext {
  currencies: AuctionCurrencyProfile[];
}

interface TvPageProps {
  auctionId: string;
  auctionName: string;
  endDate: string | null;
  channelKey: string | null;
  role: string;
}

type TvAccess = "ok" | "lost" | "signedOut";

interface OpeningBaseline {
  auctionId: string;
  latestBidTime: number | null;
}

const IDLE_AFTER_MS = 3500;
const NO_VIEWER = "";

function useCurrencyResolvers(context: AuctionCurrencyContext | undefined) {
  return useMemo(() => {
    const currencies = context?.currencies ?? [];
    const byId = new Map(currencies.map((profile) => [profile.id, profile]));
    const byCode = new Map(
      currencies.map((profile) => [profile.code, profile]),
    );
    const resolveCurrencyProfile = (currencyProfileId: string) =>
      byId.get(currencyProfileId);
    const resolveCurrency: ResolveCurrencyByCode = (code, symbol) =>
      byCode.get(code) ?? { symbol };
    return { resolveCurrencyProfile, resolveCurrency };
  }, [context]);
}

function useHeaderHeightVariable(
  headerRef: RefObject<HTMLElement | null>,
  pageRef: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const header = headerRef.current;
    const page = pageRef.current;
    if (!header || !page || typeof ResizeObserver === "undefined") return;
    const measure = () =>
      page.style.setProperty("--tv-head-h", `${header.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [headerRef, pageRef]);
}

function accessFromError(error: { status?: number }): TvAccess | null {
  if (error?.status === 403) return "lost";
  if (error?.status === 401) return "signedOut";
  return null;
}

function SignedOutSheet() {
  const t = useTranslations("auction.tv");
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const loginHref = `/login?redirectUrl=${encodeURIComponent(router.asPath)}`;

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="tv-sheet">
      <section
        role="alert"
        aria-labelledby="tv-signed-out-title"
        className="tv-sheet-card"
      >
        <span className="tv-sheet-icon" aria-hidden="true">
          <span className="icon-[tabler--lock]"></span>
        </span>
        <h2
          id="tv-signed-out-title"
          ref={headingRef}
          tabIndex={-1}
          className="tv-sheet-title"
        >
          {t("signedOut")}
        </h2>
        <a href={loginHref} className="btn btn-primary">
          <span
            className="icon-[tabler--login-2] size-5"
            aria-hidden="true"
          ></span>
          {t("signIn")}
        </a>
      </section>
    </div>
  );
}

export default function AuctionTvPage({
  auctionId,
  auctionName,
  endDate,
  channelKey,
}: TvPageProps) {
  const t = useTranslations("auction.tv");
  const [access, setAccess] = useState<{ auctionId: string; state: TvAccess }>({
    auctionId,
    state: "ok",
  });
  const accessState = access.auctionId === auctionId ? access.state : "ok";
  const headerRef = useRef<HTMLElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const idle = useIdle(IDLE_AFTER_MS);
  const visible = useDocumentVisible();
  useWakeLock();
  useHeaderHeightVariable(headerRef, pageRef);

  const realtimeAccess = useAuctionChannelKey(
    auctionId,
    channelKey ?? "",
    (key) => Channels.privateAuction(auctionId, key),
  );
  const { markAccessLost } = realtimeAccess;
  const accessLost = accessState === "lost" || realtimeAccess.accessLost;
  const stopped = accessLost || accessState === "signedOut";
  const auctionChannel = usePrivateAuctionChannel(
    auctionId,
    realtimeAccess.channelKey,
  );
  const realtimeStatus = useRealtimeStatus(auctionChannel);
  const refresh = resolveAuctionPageRefresh(
    { ...realtimeStatus, isHidden: !visible },
    POLLING_INTERVALS.high,
  );

  const markAccess = useCallback(
    (error: { status?: number }) => {
      const state = accessFromError(error);
      if (state === null) return;
      setAccess({ auctionId, state });
      if (state === "lost") markAccessLost();
    },
    [auctionId, markAccessLost],
  );

  const detailsKey = stopped ? null : auctionDetailsKey(auctionId);
  const { data, mutate } = useSWR<TvAuctionDetails>(detailsKey, fetcher, {
    refreshInterval: refresh.refreshInterval,
    revalidateOnFocus: refresh.revalidateOnFocus,
    revalidateOnReconnect: refresh.revalidateOnReconnect,
    keepPreviousData: true,
    onError: markAccess,
  });

  const { data: currencyContext } = useSWR<AuctionCurrencyContext>(
    stopped ? null : `/api/auctions/${auctionId}/currencies`,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 30000, onError: markAccess },
  );
  const { resolveCurrencyProfile, resolveCurrency } =
    useCurrencyResolvers(currencyContext);

  const { cache } = useSWRConfig();
  const refreshDetails = useCallback(() => mutate(), [mutate]);

  const handleBidNew = useCallback(
    (event: BidNewEvent) => {
      if (event.auctionId !== auctionId) return;
      const current: TvAuctionDetails | undefined = cache.get(
        auctionDetailsKey(auctionId),
      )?.data;
      if (!current) return;
      const { items } = applyBidNewEventToAuctionItems(
        current.items,
        event,
        NO_VIEWER,
      );
      if (items === current.items) return;
      void mutate({ ...current, items }, { revalidate: false });
    },
    [auctionId, cache, mutate],
  );

  useEvent(auctionChannel, Events.BID_NEW, handleBidNew);
  useEvent(auctionChannel, Events.ITEM_CREATED, refreshDetails);
  useOnRealtimeReconnect(auctionChannel, refreshDetails);
  useOnChannelChange(auctionChannel, refreshDetails);

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const [baseline, setBaseline] = useState<OpeningBaseline | null>(null);
  if (data && baseline?.auctionId !== auctionId) {
    setBaseline({ auctionId, latestBidTime: latestBidTime(items) });
  }
  const openedAt =
    baseline?.auctionId === auctionId ? baseline.latestBidTime : undefined;
  const newBidItemId =
    openedAt === undefined ? null : sessionNewBidItemId(items, openedAt);
  const lots = useMemo(() => orderTvLots(items), [items]);

  const name = data?.auction.name ?? auctionName;
  const pageTitle = t("pageTitle", { name });

  if (accessLost) {
    return (
      <div className="tv-page tv-page--message">
        <Head>
          <title>{pageTitle}</title>
        </Head>
        <AuctionAccessLost auctionName={name} />
      </div>
    );
  }

  return (
    <div ref={pageRef} className={idle ? "tv-page is-idle" : "tv-page"}>
      <Head>
        <title>{pageTitle}</title>
      </Head>
      <TvHeader
        ref={headerRef}
        auctionName={name}
        endDate={data?.auction.endDate ?? endDate}
        items={data ? items : null}
        channel={auctionChannel}
        resolveCurrency={resolveCurrency}
        resolveCurrencyProfile={resolveCurrencyProfile}
      />
      <SeasonGarland />
      <main className="tv-main">
        {data && (
          <TvGrid
            lots={lots}
            newBidItemId={newBidItemId}
            resolveCurrencyProfile={resolveCurrencyProfile}
          />
        )}
      </main>
      <TvControls auctionId={auctionId} />
      {accessState === "signedOut" && <SignedOutSheet />}
    </div>
  );
}

export const getServerSideProps = withAuth(async (context) => {
  const auctionId = context.params?.id as string;
  const userId = context.session.user.id;
  const auction = await auctionService.getAuctionForDetailPage(auctionId);

  if (!auction) {
    return { redirect: { destination: "/dashboard", permanent: false } };
  }

  let membership = await auctionService.getUserMembership(auctionId, userId);

  if (!membership && canAutoJoin(auction)) {
    const hasLeft = await auctionService.hasUserLeftAuction(auctionId, userId);
    if (hasLeft) {
      return {
        redirect: { destination: `/auctions/${auctionId}`, permanent: false },
      };
    }
    membership = await auctionService.autoJoinAuction(auctionId, userId);
  }

  if (!membership) {
    return { redirect: { destination: "/dashboard", permanent: false } };
  }

  const [messages, channelKey] = await Promise.all([
    getMessages(context.locale as Locale),
    getAuctionChannelKey(auctionId),
  ]);

  return {
    props: {
      auctionId,
      auctionName: auction.name,
      endDate: auction.endDate,
      channelKey,
      role: membership.role,
      messages,
    },
  };
});
