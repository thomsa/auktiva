import { type FormEvent, useState, useCallback, useId, useRef } from "react";
import Link from "next/link";
import { getMessages, Locale, useFormatters } from "@/i18n";
import { Navbar } from "@/components/layout/navbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SeasonGarland } from "@/components/seasonal";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LotMarker } from "@/components/paper";
import { ItemsSidebar, SidebarItem } from "@/components/item/ItemsSidebar";
import { DiscussionSection } from "@/components/item/DiscussionSection";
import {
  ItemBidPanel,
  ItemBidTicket,
  StickyBidBar,
  formatBidSerial,
  useTearOff,
  type BidDetailsProps,
  type BidStubDenomination,
  type BidStubProps,
  type BidStubValues,
  type BidSummaryProps,
  type ItemBidPanelState,
} from "@/components/item/bid-ticket";
import { AuctionAccessLost } from "@/components/auction/AuctionAccessLost";
import { Button } from "@/components/ui/button";
import { RichTextRenderer } from "@/components/ui/rich-text-editor";
import { useToast } from "@/components/ui/toast";
import { usePollingInterval } from "@/hooks/ui";
import {
  useAuctionChannelKey,
  useItemChannel,
  useEvent,
  useOnChannelChange,
  useOnRealtimeReconnect,
  useRealtimeSWRConfig,
  Channels,
  Events,
} from "@/hooks/realtime";
import type { BidNewEvent } from "@/lib/realtime/events";
import {
  applyBidNewEvent,
  createBidRevalidationTracker,
} from "@/lib/realtime/bid-merge";
import { withAuth } from "@/lib/auth/withAuth";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { useTranslations } from "next-intl";
import * as auctionService from "@/lib/services/auction.service";
import * as itemService from "@/lib/services/item.service";
import * as userService from "@/lib/services/user.service";
import {
  formatAuctionAmount,
  formatAuctionBidDisplay,
  type CurrencyDisplayProfile,
} from "@/lib/currency-display";
import { getMinimumNextBid } from "@/lib/bid-minimum";
import { isResultItemEnded } from "@/lib/results-summary";

interface Bid {
  id: string;
  amount: number;
  normalizedAmount: number | null;
  enteredRepresentation: unknown;
  currencyProfile: {
    id: string;
    symbol: string;
    inputMode: "SCALAR" | "DENOMINATION";
    fractionMode: "INTEGER_ONLY" | "DECIMAL";
    precision: number;
    denominationConfig: unknown;
  } | null;
  createdAt: string;
  isAnonymous: boolean;
  user: {
    id: string;
    name: string | null;
  } | null; // null if anonymous to viewer
}

interface Discussion {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  parentId: string | null;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  replies: Discussion[];
}

interface ItemDetailProps {
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  auction: {
    id: string;
    name: string;
    bidderVisibility: string;
    /** Ends items that have no end date of their own. */
    endDate: string | null;
    /** Current realtime channel key; only members receive it. */
    channelKey: string;
  };
  auctionItems: SidebarItem[];
  itemSidebarCollapsed: boolean;
  item: {
    id: string;
    name: string;
    description: string | null;
    currencyCode: string;
    currency: {
      code: string;
      name: string;
      symbol: string;
    };
    startingBid: number;
    minBidIncrement: number;
    currentBid: number | null;
    highestBidderId: string | null;
    bidderAnonymous: boolean;
    endDate: string | null;
    createdAt: string;
    isPublished: boolean;
    discussionsEnabled: boolean;
    antiSnipeEnabled: boolean;
    antiSnipeThresholdSeconds: number;
    antiSnipeExtensionSeconds: number;
    creator: {
      id: string;
      name: string | null;
      email: string;
    };
  };
  lotNumber: number | null;
  bids: Bid[];
  discussions: Discussion[];
  isHighestBidder: boolean;
  canBid: boolean;
  canEdit: boolean;
  isItemOwner: boolean;
  isOwnerOrAdmin: boolean;
  winnerEmail: string | null;
  images: Array<{
    id: string;
    url: string;
    publicUrl: string;
    order: number;
  }>;
}

interface ItemResponse {
  item: ItemDetailProps["item"];
  bids: Bid[];
}

interface AuctionCurrencyProfile {
  id: string;
  code: string;
  name: string;
  symbol: string;
  inputMode: "SCALAR" | "DENOMINATION";
  fractionMode: "INTEGER_ONLY" | "DECIMAL";
  precision: number;
  denominationConfig: unknown;
  isBase: boolean;
  isArchived: boolean;
}

interface AuctionCurrencyContextResponse {
  currencies: AuctionCurrencyProfile[];
  baseCurrency: AuctionCurrencyProfile | null;
}

interface BidErrorResponse {
  message?: string;
  details?: {
    type?: string;
    violations?: Array<{ message?: unknown }>;
  };
}

const EMPTY_STUB_VALUES: BidStubValues = {
  amount: "",
  denominations: {},
  isAnonymous: false,
  profileId: "",
};

function parseDenominationConfig(rawConfig: unknown): unknown {
  if (typeof rawConfig !== "string") return rawConfig;
  try {
    return JSON.parse(rawConfig);
  } catch {
    return null;
  }
}

function denominationComponentsOf(
  profile: AuctionCurrencyProfile | null,
): BidStubDenomination[] {
  if (!profile || profile.inputMode !== "DENOMINATION") return [];
  const parsedConfig = parseDenominationConfig(profile.denominationConfig);
  const components =
    parsedConfig && typeof parsedConfig === "object"
      ? (parsedConfig as { components?: unknown }).components
      : null;
  if (!Array.isArray(components)) return [];
  return components
    .filter(
      (component): component is { key: string; label?: string } =>
        typeof component === "object" &&
        component !== null &&
        typeof (component as { key?: unknown }).key === "string",
    )
    .map((component) => ({
      key: component.key,
      label: component.label || component.key,
    }));
}

function denominationTotals(
  components: BidStubDenomination[],
  values: Record<string, string>,
): Record<string, number> {
  return components.reduce<Record<string, number>>((totals, component) => {
    const raw = values[component.key];
    const parsed = raw ? Number(raw) : 0;
    totals[component.key] = Number.isFinite(parsed) ? parsed : 0;
    return totals;
  }, {});
}

function ruleViolationMessages(result: BidErrorResponse): string[] {
  if (result.details?.type !== "RULE_VIOLATION") return [];
  const violations = result.details.violations;
  if (!Array.isArray(violations)) return [];
  return violations
    .map((violation) => violation.message)
    .filter((message): message is string => typeof message === "string");
}

function itemAmountProfile(
  profiles: AuctionCurrencyProfile[],
  item: ItemDetailProps["item"],
): CurrencyDisplayProfile {
  return (
    profiles.find((profile) => profile.code === item.currencyCode) ?? {
      symbol: item.currency.symbol,
    }
  );
}

function panelStateFor({
  isEnded,
  isItemOwner,
}: {
  isEnded: boolean;
  isItemOwner: boolean;
}): ItemBidPanelState {
  if (isEnded) return "ended";
  return isItemOwner ? "owner" : "closed";
}

export default function ItemDetailPage({
  user,
  auction,
  auctionItems,
  itemSidebarCollapsed: initialSidebarCollapsed,
  item: initialItem,
  lotNumber,
  bids: initialBids,
  discussions: initialDiscussions,
  canBid,
  canEdit,
  isItemOwner,
  isOwnerOrAdmin,
  winnerEmail,
  images,
}: ItemDetailProps) {
  const t = useTranslations("item");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const tAuction = useTranslations("auction");
  const tEdit = useTranslations("item.edit");
  const { formatDate } = useFormatters();
  const { showToast } = useToast();
  const bidPanelTitleId = useId();
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [stubValues, setStubValues] = useState(EMPTY_STUB_VALUES);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const submittingRef = useRef(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    initialSidebarCollapsed,
  );
  const [showEndModal, setShowEndModal] = useState(false);
  const [isEndingItem, setIsEndingItem] = useState(false);
  const tearOff = useTearOff(initialItem.id);

  // Check if item has ended (use initialItem for initial polling config)
  const initialIsEnded = isResultItemEnded(
    initialItem.endDate,
    auction.endDate,
  );

  // Use critical priority for active bidding, pauses when tab hidden
  const baseRefreshInterval = usePollingInterval({
    priority: "critical",
    disabled: !!initialIsEnded,
  });

  // The auction's channel key follows rotations (a member lost access). When
  // this viewer is the one who lost access, the page stops fetching and
  // shows why.
  const realtimeAccess = useAuctionChannelKey(
    auction.id,
    auction.channelKey,
    (channelKey) => Channels.item(initialItem.id, channelKey),
  );
  const { accessLost, markAccessLost } = realtimeAccess;
  const itemChannel = useItemChannel(initialItem.id, realtimeAccess.channelKey);

  // Get SWR config based on realtime connection status
  // When realtime is connected: disables polling (updates come via WebSocket)
  // When realtime is disconnected: falls back to polling
  const swrConfig = useRealtimeSWRConfig(baseRefreshInterval, itemChannel);

  // A 403 means the viewer is no longer a member of the auction.
  const handleFetchError = useCallback(
    (fetchError: { status?: number }) => {
      if (fetchError?.status === 403) markAccessLost();
    },
    [markAccessLost],
  );

  // Live bids that still need the item API: a currency profile this page
  // could not resolve yet, or a hidden bidder this viewer may know more about.
  const [bidRevalidation, setBidRevalidation] = useState(
    createBidRevalidationTracker,
  );

  // The page stays mounted when the sidebar or a notification moves to
  // another item, so the state that belongs to one item starts fresh: a bid
  // typed for one item must never be sent for the next. The auction-wide
  // access state follows the auction id in useAuctionChannelKey.
  const [stateItemId, setStateItemId] = useState(initialItem.id);
  if (stateItemId !== initialItem.id) {
    setStateItemId(initialItem.id);
    setSelectedImageIndex(0);
    setStubValues(EMPTY_STUB_VALUES);
    setError(null);
    setIsLoading(false);
    setShowEndModal(false);
    setIsEndingItem(false);
    setBidRevalidation(createBidRevalidationTracker());
  }

  // Fetch latest item data with SWR
  const { data, mutate } = useSWR<ItemResponse>(
    accessLost ? null : `/api/auctions/${auction.id}/items/${initialItem.id}`,
    fetcher,
    {
      fallbackData: { item: initialItem, bids: initialBids },
      refreshInterval: swrConfig.refreshInterval,
      revalidateOnFocus: swrConfig.revalidateOnFocus,
      revalidateOnReconnect: swrConfig.revalidateOnReconnect,
      revalidateIfStale: swrConfig.revalidateIfStale,
      // SWR reports success only for a fetch no later mutation overlapped,
      // so its bids include every bid merged from realtime events so far.
      onSuccess: bidRevalidation.settle,
      onError: handleFetchError,
    },
  );
  useOnRealtimeReconnect(itemChannel, mutate);
  // After a key rotation, catch up once on the new channel.
  useOnChannelChange(itemChannel, mutate);

  const { data: currencyContext } = useSWR<AuctionCurrencyContextResponse>(
    accessLost ? null : `/api/auctions/${auction.id}/currencies`,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
      onError: handleFetchError,
    },
  );

  // Handle realtime bid events - optimistically update UI with event data
  const currencyProfiles = currencyContext?.currencies;
  const handleNewBid = useCallback(
    (event: BidNewEvent) => {
      void mutate(
        (cached) => {
          // SWR renders fallbackData before storing a response in its cache.
          const current = cached ?? { item: initialItem, bids: initialBids };
          const result = applyBidNewEvent(current, event, currencyProfiles);
          bidRevalidation.record(result);
          return result.state;
        },
        {
          // SWR asks after applying the update above. While a bid still lacks
          // its currency profile or hides its bidder, every bid mutation
          // refetches, because SWR drops a refetch that a newer mutation
          // overlaps.
          revalidate: bidRevalidation.shouldRevalidate,
        },
      );
    },
    [bidRevalidation, currencyProfiles, initialBids, initialItem, mutate],
  );

  useEvent(itemChannel, Events.BID_NEW, handleNewBid);

  const item = data?.item ?? initialItem;
  const bids: Bid[] = data?.bids ?? initialBids;
  const availableCurrencyProfiles =
    currencyContext?.currencies.filter((profile) => !profile.isArchived) ?? [];

  const selectedCurrencyProfile =
    availableCurrencyProfiles.find(
      (profile) => profile.id === stubValues.profileId,
    ) ??
    currencyContext?.baseCurrency ??
    availableCurrencyProfiles[0] ??
    null;

  const denominationComponents = denominationComponentsOf(
    selectedCurrencyProfile,
  );
  const isDenominationMode = denominationComponents.length > 0;

  const isHighestBidder = item.highestBidderId === user.id;

  // Use item from SWR data so it updates after ending. Items without their
  // own end date end with the auction (same rule as placing a bid).
  const isEnded = isResultItemEnded(item.endDate, auction.endDate);
  const canPlaceBid = canBid && !isEnded;

  const minBid = getMinimumNextBid(item);
  const amountProfile = itemAmountProfile(availableCurrencyProfiles, item);
  const formatItemAmount = (amount: number) =>
    formatAuctionAmount(amount, amountProfile);
  const minimumLabel = formatItemAmount(minBid);
  const currentAmount = formatItemAmount(item.currentBid || item.startingBid);

  const antiSnipeNote = !item.antiSnipeEnabled
    ? null
    : item.antiSnipeThresholdSeconds >= 60 &&
        item.antiSnipeExtensionSeconds >= 60
      ? t("bid.antiSnipeInfo", {
          minutes: Math.round(item.antiSnipeThresholdSeconds / 60),
          extension: Math.round(item.antiSnipeExtensionSeconds / 60),
        })
      : t("bid.antiSnipeInfoSeconds", {
          seconds: item.antiSnipeThresholdSeconds,
          extension: item.antiSnipeExtensionSeconds,
        });

  const bidSummary: BidSummaryProps = {
    titleId: bidPanelTitleId,
    currentAmount,
    startingAmount: formatItemAmount(item.startingBid),
    isLeading: isHighestBidder,
    isLive: !isEnded,
    deadline: {
      endsAt: item.endDate ?? auction.endDate,
      isEnded,
      antiSnipeNote,
    },
    channel: itemChannel,
  };

  const bidDetails: BidDetailsProps = {
    currencyName: item.currency.name,
    minimumStep: formatItemAmount(item.minBidIncrement),
    totalBids: bids.length,
  };

  const updateStubValues = (patch: Partial<BidStubValues>) => {
    setError(null);
    setStubValues((current) => ({ ...current, ...patch }));
  };

  const validateBid = (): string | null => {
    if (isDenominationMode) {
      const totals = denominationTotals(
        denominationComponents,
        stubValues.denominations,
      );
      const total = Object.values(totals).reduce((sum, v) => sum + v, 0);
      return total > 0 ? null : tErrors("bid.placeFailed");
    }
    const amount = parseFloat(stubValues.amount);
    return isNaN(amount) || amount < minBid
      ? tErrors("validation.minBid", { symbol: "", amount: minimumLabel })
      : null;
  };

  const bidRequestBody = () => ({
    amount: isDenominationMode ? undefined : parseFloat(stubValues.amount),
    enteredRepresentation: isDenominationMode
      ? {
          components: denominationTotals(
            denominationComponents,
            stubValues.denominations,
          ),
        }
      : undefined,
    currencyProfileId: selectedCurrencyProfile?.id,
    isAnonymous:
      auction.bidderVisibility === "PER_BID"
        ? stubValues.isAnonymous
        : undefined,
  });

  const bidErrorMessage = (result: BidErrorResponse) => {
    const violations = ruleViolationMessages(result);
    if (violations.length > 0) return violations.join(t("bid.ruleSeparator"));
    return result.message || tErrors("bid.placeFailed");
  };

  const submitBid = async (): Promise<boolean> => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/auctions/${auction.id}/items/${item.id}/bids`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bidRequestBody()),
        },
      );
      if (res.ok) return true;
      setError(bidErrorMessage((await res.json()) as BidErrorResponse));
      return false;
    } catch {
      setError(tErrors("generic"));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const writeAcceptedBid = async () => {
    await mutate();
    setStubValues((current) => ({
      ...current,
      amount: "",
      denominations: {},
    }));
  };

  const handleBid = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || tearOff.isRunning) return;
    const restoreFocus = event.currentTarget.contains(document.activeElement);
    const validationError = validateBid();
    setError(validationError);
    if (validationError) return;
    submittingRef.current = true;
    try {
      if (!(await submitBid())) return;
      showToast(t("bid.bidPlaced"), "success");
      await tearOff.run({ write: writeAcceptedBid, restoreFocus });
    } finally {
      submittingRef.current = false;
    }
  };

  const bidStub: BidStubProps = {
    serial: formatBidSerial(bids.length),
    lotNumber,
    minimum: minBid,
    minimumLabel,
    unit: selectedCurrencyProfile?.symbol || item.currency.symbol,
    step:
      selectedCurrencyProfile?.fractionMode === "INTEGER_ONLY" ? "1" : "0.01",
    currencyOptions: availableCurrencyProfiles.map(({ id, name, symbol }) => ({
      id,
      name,
      symbol,
    })),
    selectedProfileId: selectedCurrencyProfile?.id ?? "",
    denominations: denominationComponents,
    allowAnonymous: auction.bidderVisibility === "PER_BID",
    values: stubValues,
    onValuesChange: updateStubValues,
    error,
    isSubmitting: isLoading,
    isLocked: tearOff.isRunning,
    onSubmit: handleBid,
  };

  const toggleSidebar = async () => {
    const newValue = !sidebarCollapsed;
    setSidebarCollapsed(newValue);
    // Persist to server
    try {
      await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemSidebarCollapsed: newValue }),
      });
    } catch (err) {
      console.error("Failed to save sidebar preference:", err);
    }
  };

  const handleEndItem = async () => {
    setIsEndingItem(true);
    try {
      const res = await fetch(`/api/auctions/${auction.id}/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endDate: new Date().toISOString() }),
      });

      if (!res.ok) {
        const data = await res.json();
        showToast(data.message || tEdit("endFailed"), "error");
      } else {
        showToast(tEdit("endNowSuccess"), "success");
        await mutate();
        setShowEndModal(false);
      }
    } catch {
      showToast(tErrors("generic"), "error");
    } finally {
      setIsEndingItem(false);
    }
  };

  if (accessLost) {
    return (
      <div className="min-h-screen bg-base-200 relative overflow-x-hidden">
        <div className="relative z-10 mb-5 sm:mb-0">
          <Navbar user={user} />
          <main className="min-h-[calc(100vh-64px)]">
            <AuctionAccessLost auctionName={auction.name} />
          </main>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200 relative overflow-x-hidden">
      <div className="relative z-10 mb-5 sm:mb-0">
        <Navbar user={user} />

        {/* Clear of the side safe areas in iPhone landscape */}
        <div className="flex h-[calc(100dvh-64px)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
          {/* Items Sidebar */}
          <ItemsSidebar
            items={auctionItems}
            auctionId={auction.id}
            auctionEndDate={auction.endDate}
            currentItemId={initialItem.id}
            userId={user.id}
            collapsed={sidebarCollapsed}
            onToggle={toggleSidebar}
          />

          {/* Main Content Area: the page's own scroll container. `relative`
              so the seasonal garland mounts at its top and scrolls away
              with the content; `season-page` takes the garland's padding. */}
          <main className="relative flex-1 overflow-y-auto">
            <SeasonGarland />
            <div
              className={`season-page container mx-auto px-4 py-8 max-w-6xl md:pb-20 ${
                canPlaceBid
                  ? "pb-[calc(80px+5rem+env(safe-area-inset-bottom))]"
                  : "pb-[calc(80px+env(safe-area-inset-bottom))]"
              }`}
            >
              <div className="mb-6 flex items-center justify-between ">
                <Link
                  href={`/auctions/${auction.id}`}
                  className="btn btn-ghost btn-sm gap-2 hover:bg-base-content/5 w-full"
                >
                  <span className="icon-[tabler--arrow-left] size-4 text-wrap"></span>
                  {tAuction("invite.backTo", { name: auction.name })}
                </Link>
              </div>

              {/* Draft Banner - Only visible to item owner */}
              {!item.isPublished && isItemOwner && (
                <div className="alert alert-warning mb-6 shadow-lg border border-warning/30">
                  <span className="icon-[tabler--eye-off] size-6"></span>
                  <div className="flex-1">
                    <h3 className="font-bold">{tEdit("statusDraft")}</h3>
                    <p className="text-sm">{tEdit("draftDescription")}</p>
                  </div>
                  <Link
                    href={`/auctions/${auction.id}/items/${item.id}/edit`}
                    className="btn btn-warning btn-sm gap-1"
                  >
                    <span className="icon-[tabler--eye] size-4"></span>
                    {tEdit("publish")}
                  </Link>
                </div>
              )}

              <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_384px] xl:grid-rows-[auto_1fr] xl:gap-x-8">
                <section className="min-w-0 rounded-box border border-hair bg-base-100 p-5 shadow-lift sm:p-8 xl:col-start-1 xl:row-start-1">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
                    <div className="flex w-full min-w-0 items-start gap-3">
                      <LotMarker
                        number={lotNumber}
                        size="lg"
                        index={lotNumber ?? 0}
                      />
                      <div className="min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2 wrap-break-word">
                          {item.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-2 text-sm text-base-content/60">
                          <span className="icon-[tabler--user] size-4"></span>
                          <span>{t("listedBy")}</span>
                          <span className="font-medium text-base-content/80">
                            {item.creator.name || item.creator.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 self-start w-full sm:w-auto flex-col items-end">
                      {isItemOwner && (
                        <span className="badge badge-secondary font-bold gap-1 w-auto whitespace-nowrap sm:w-full">
                          <span className="icon-[tabler--tag] size-3"></span>
                          {t("yourListing")}
                        </span>
                      )}
                      {isEnded && (
                        <StatusBadge
                          status="ended"
                          className="w-auto justify-center sm:w-full"
                        />
                      )}
                      {canEdit && (
                        <Link
                          href={`/auctions/${auction.id}/items/${item.id}/edit`}
                          className="btn btn-outline btn-sm gap-2 w-full"
                        >
                          <span className="icon-[tabler--edit] size-4"></span>
                          {tCommon("edit")}
                        </Link>
                      )}
                    </div>
                  </div>

                  {/* Image Gallery */}
                  {images.length > 0 ? (
                    <div>
                      {/* Main Image with Navigation */}
                      <div className="relative aspect-video bg-base-200/50 rounded-2xl overflow-hidden mb-4 border border-base-content/5 shadow-inner group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={images[selectedImageIndex]?.publicUrl}
                          alt={t("gallery.imageAlt", {
                            title: item.name,
                            current: selectedImageIndex + 1,
                            total: images.length,
                          })}
                          className="w-full h-full object-contain"
                        />
                        {/* Navigation Buttons */}
                        {images.length > 1 && (
                          <>
                            <button
                              onClick={() =>
                                setSelectedImageIndex((prev) =>
                                  prev === 0 ? images.length - 1 : prev - 1,
                                )
                              }
                              className="absolute left-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-base-100/80 backdrop-blur border-none hover:bg-base-100 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                              aria-label={t("gallery.previousImage")}
                            >
                              <span className="icon-[tabler--chevron-left] size-5"></span>
                            </button>
                            <button
                              onClick={() =>
                                setSelectedImageIndex((prev) =>
                                  prev === images.length - 1 ? 0 : prev + 1,
                                )
                              }
                              className="absolute right-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-base-100/80 backdrop-blur border-none hover:bg-base-100 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                              aria-label={t("gallery.nextImage")}
                            >
                              <span className="icon-[tabler--chevron-right] size-5"></span>
                            </button>
                            {/* Image Counter */}
                            <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full font-medium">
                              {t("gallery.counter", {
                                current: selectedImageIndex + 1,
                                total: images.length,
                              })}
                            </div>
                          </>
                        )}
                      </div>
                      {/* Thumbnails */}
                      {images.length > 1 && (
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-transparent">
                          {images.map((img, index) => (
                            <button
                              key={img.id}
                              onClick={() => setSelectedImageIndex(index)}
                              className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                                index === selectedImageIndex
                                  ? "border-primary ring-2 ring-primary/20"
                                  : "border-transparent opacity-70 hover:opacity-100 hover:border-base-300"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img.publicUrl}
                                alt={t("gallery.thumbnail", {
                                  index: index + 1,
                                })}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="aspect-video bg-base-200/50 rounded-2xl flex items-center justify-center border border-base-content/5">
                      <div className="text-center text-base-content/30">
                        <span className="icon-[tabler--photo-off] size-16 mb-2"></span>
                        <p>{t("gallery.noImages")}</p>
                      </div>
                    </div>
                  )}
                </section>

                <aside className="item-bid-aside min-w-0 xl:col-start-2 xl:row-[1/-1] xl:self-start">
                  {canPlaceBid ? (
                    <ItemBidTicket
                      summary={bidSummary}
                      details={bidDetails}
                      stub={bidStub}
                      tearOff={tearOff}
                    />
                  ) : (
                    <ItemBidPanel
                      summary={bidSummary}
                      details={bidDetails}
                      state={panelStateFor({ isEnded, isItemOwner })}
                      winnerEmail={winnerEmail}
                      onEndBidding={
                        canEdit && isItemOwner && !isEnded
                          ? () => setShowEndModal(true)
                          : null
                      }
                    />
                  )}
                </aside>

                <section className="min-w-0 rounded-box border border-hair bg-base-100 p-5 shadow-lift sm:p-8 xl:col-start-1 xl:row-start-2 xl:self-start">
                  {item.description && (
                    <div className="mb-8">
                      <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
                        <span className="icon-[tabler--file-description] size-5 text-primary"></span>
                        {t("create.description")}
                      </h2>
                      <div className="bg-base-200/30 p-4 rounded-xl border border-base-content/5">
                        <RichTextRenderer
                          content={item.description}
                          className="text-base-content/80"
                        />
                      </div>
                    </div>
                  )}

                  {/* Bid History */}
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="font-bold text-lg flex items-center gap-2">
                        <span className="icon-[tabler--history] size-5 text-secondary"></span>
                        {t("history.title")}
                        <span className="badge badge-sm badge-ghost">
                          {bids.length}
                        </span>
                      </h2>
                    </div>

                    {bids.length === 0 ? (
                      <div className="text-center py-12 bg-base-200/30 rounded-xl border border-base-content/5 border-dashed">
                        <div className="bg-base-200 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                          <span className="icon-[tabler--gavel] size-6 text-base-content/30"></span>
                        </div>
                        <p className="text-base-content/60 font-medium">
                          {t("history.noBids")}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {bids.map((bid, index) => (
                          <div
                            key={bid.id}
                            className={`flex justify-between items-center p-4 rounded-xl border transition-all ${
                              index === 0
                                ? "bg-primary/5 border-primary/20 shadow-sm"
                                : "bg-base-100 border-base-content/5 hover:bg-base-200/50"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  index === 0
                                    ? "bg-primary text-primary-content"
                                    : "bg-base-300 text-base-content/60"
                                }`}
                              >
                                {index === 0 ? (
                                  <span className="icon-[tabler--trophy] size-4"></span>
                                ) : (
                                  <span className="icon-[tabler--user] size-4"></span>
                                )}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-semibold ${
                                      index === 0 ? "text-primary" : ""
                                    }`}
                                  >
                                    {bid.user
                                      ? bid.user.name || t("history.anonymous")
                                      : t("history.anonymous")}
                                  </span>
                                  {index === 0 && (
                                    <span className="badge badge-primary badge-xs">
                                      {t("history.highest")}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-base-content/50">
                                  {formatDate(bid.createdAt)}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-pen tabular-nums lining-nums text-lg">
                                {formatAuctionBidDisplay({
                                  amount: bid.amount,
                                  enteredRepresentation:
                                    bid.enteredRepresentation,
                                  profile: bid.currencyProfile,
                                  fallbackSymbol: item.currency.symbol,
                                })}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="divider opacity-50"></div>

                  {/* Discussions Section */}
                  <DiscussionSection
                    key={initialItem.id}
                    auctionId={auction.id}
                    itemId={initialItem.id}
                    channelKey={realtimeAccess.channelKey}
                    currentUserId={user.id}
                    itemCreatorId={initialItem.creator.id}
                    isOwnerOrAdmin={isOwnerOrAdmin}
                    initialDiscussions={initialDiscussions}
                    discussionsEnabled={initialItem.discussionsEnabled}
                  />
                </section>
              </div>
            </div>
          </main>
        </div>
      </div>

      {canPlaceBid && (
        <StickyBidBar
          form={tearOff.stub}
          focusField={tearOff.focusField}
          currentAmount={currentAmount}
          minimumLabel={minimumLabel}
          isLeading={isHighestBidder}
          suspended={tearOff.isRunning}
        />
      )}

      <MobileBottomNav />

      {/* End Item Confirmation Modal */}
      {showEndModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <span className="icon-[tabler--alert-triangle] size-5 text-warning"></span>
              {tEdit("confirmEnd", { name: item.name })}
            </h3>
            <p className="py-4 text-base-content/70">
              {tEdit("endDescription")}
            </p>
            <p className="text-sm text-base-content/60">
              {bids.length > 0
                ? tEdit("endMessageWithBids")
                : tEdit("endMessageNoBids")}
            </p>
            <div className="modal-action">
              <button
                className="btn btn-ghost"
                onClick={() => setShowEndModal(false)}
                disabled={isEndingItem}
              >
                {tCommon("cancel")}
              </button>
              <Button
                onClick={handleEndItem}
                variant="error"
                isLoading={isEndingItem}
                loadingText={tCommon("loading")}
              >
                <span className="icon-[tabler--player-stop] size-4"></span>
                {tEdit("endButton")}
              </Button>
            </div>
          </div>
          <div
            className="modal-backdrop bg-black/50"
            onClick={() => !isEndingItem && setShowEndModal(false)}
          ></div>
        </div>
      )}
    </div>
  );
}
export const getServerSideProps = withAuth(async (context) => {
  const auctionId = context.params?.id as string;
  const itemId = context.params?.itemId as string;

  // Check membership with auction info
  const membership = await auctionService.getUserMembershipWithAuction(
    auctionId,
    context.session.user.id,
  );

  if (!membership) {
    return {
      redirect: {
        destination: "/dashboard",
        permanent: false,
      },
    };
  }

  // Get item detail for page
  const itemData = await itemService.getItemDetailPageData(
    itemId,
    auctionId,
    context.session.user.id,
    membership.auction.bidderVisibility,
    auctionService.isAdmin(membership),
    membership.auction.endDate,
  );

  if (!itemData) {
    return {
      redirect: {
        destination: `/auctions/${auctionId}`,
        permanent: false,
      },
    };
  }

  // Get sidebar items
  const auctionItems = await itemService.getAuctionItemsForListPage(
    auctionId,
    context.session.user.id,
  );

  // Get user settings
  const userSettings = await userService.getUserSettings(
    context.session.user.id,
  );

  return {
    props: {
      user: {
        id: context.session.user.id,
        name: context.session.user.name || null,
        email: context.session.user.email || "",
      },
      auction: {
        id: membership.auction.id,
        name: membership.auction.name,
        bidderVisibility: membership.auction.bidderVisibility,
        endDate: membership.auction.endDate?.toISOString() ?? null,
        channelKey: membership.auction.channelKey,
      },
      auctionItems,
      itemSidebarCollapsed: userSettings?.itemSidebarCollapsed ?? false,
      item: itemData.item,
      lotNumber: itemData.lotNumber,
      bids: itemData.bids,
      discussions: itemData.discussions,
      isHighestBidder: itemData.isHighestBidder,
      canBid: itemData.canBid,
      canEdit: itemData.canEdit,
      isItemOwner: itemData.isItemOwner,
      isOwnerOrAdmin: auctionService.isAdmin(membership),
      winnerEmail: itemData.winnerEmail,
      images: itemData.images,
      messages: await getMessages(context.locale as Locale),
    },
  };
});
