import type { ReactNode } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  getBidStatus,
  getEffectiveItemEndDate,
  isItemEnded,
} from "@/utils/auction-helpers";
import { useFormatters } from "@/i18n";
import { stripHtmlTags } from "@/components/ui/rich-text-editor";
import { StatusBadge } from "@/components/common/StatusBadge";
import {
  BidLadder,
  LotMarker,
  Ticket,
  TicketShadow,
  type LadderStanding,
} from "@/components/paper";
import type { CurrencyDisplayProfile } from "@/lib/currency-display";
import type { LadderBid } from "@/lib/ladder-bid";

export interface LotItem {
  id: string;
  name: string;
  description: string | null;
  currencyCode: string;
  startingBid: number;
  currentBid: number | null;
  endDate: string | null;
  creatorId: string;
  thumbnailUrl: string | null;
  highestBidderId?: string | null;
  userHasBid?: boolean;
  isPublished?: boolean;
  lotNumber: number | null;
  lastBids: LadderBid[];
  currency: { symbol: string };
  _count: {
    bids: number;
  };
}

export type ResolveCurrencyProfile = (
  currencyProfileId: string,
) => CurrencyDisplayProfile | null | undefined;

export interface LotCardProps {
  item: LotItem;
  auctionId: string;
  auctionEndDate: string | null;
  userId: string;
  isAdmin: boolean;
  index: number;
  glowKey?: string | null;
  resolveCurrencyProfile?: ResolveCurrencyProfile;
}

type LotStampKind = "won" | "lost" | "ended" | "winning" | "outbid" | "mine";

type LotViewInput = Pick<
  LotCardProps,
  "item" | "auctionId" | "auctionEndDate" | "userId" | "isAdmin"
>;

export interface LotView {
  ended: boolean;
  isDraft: boolean;
  canEdit: boolean;
  stamp: LotStampKind | null;
  standing: LadderStanding;
  itemHref: string;
  editHref: string;
  endDate: string | null;
}

const TEAR_FROM_BOTTOM = "var(--ladder-height) + 2.875rem + 4px";

export const lotTitleLinkClass =
  "lot-link decoration-pen/40 decoration-2 underline-offset-[3px] group-hover:underline focus-visible:outline-hidden after:absolute after:inset-0 after:z-[1] after:content-['']";

const lotCardFocusRingClass =
  "rounded-[5px] outline-offset-4 outline-pen has-[.lot-link:focus-visible]:outline-2";

function lotStampKind(
  item: LotItem,
  userId: string,
  ended: boolean,
): LotStampKind | null {
  if (item.userHasBid) {
    return getBidStatus(item.highestBidderId === userId, ended);
  }
  if (ended) return "ended";
  return item.creatorId === userId ? "mine" : null;
}

function lotStanding(item: LotItem, userId: string): LadderStanding {
  if (!item.userHasBid) return null;
  return item.highestBidderId === userId ? "leading" : "outbid";
}

export function lotView({
  item,
  auctionId,
  auctionEndDate,
  userId,
  isAdmin,
}: LotViewInput): LotView {
  const ended = isItemEnded(item.endDate, auctionEndDate);
  const isDraft = item.isPublished === false;
  const itemHref = `/auctions/${auctionId}/items/${item.id}`;

  return {
    ended,
    isDraft,
    canEdit: item.creatorId === userId || isAdmin,
    stamp: isDraft ? null : lotStampKind(item, userId, ended),
    standing: lotStanding(item, userId),
    itemHref,
    editHref: `${itemHref}/edit`,
    endDate: getEffectiveItemEndDate(item.endDate, auctionEndDate),
  };
}

export function LotStamp({
  kind,
  size = "sm",
  className,
}: {
  kind: LotStampKind;
  size?: "xs" | "sm";
  className?: string;
}) {
  const t = useTranslations("item");
  if (kind === "mine") {
    return (
      <StatusBadge
        variant="mine"
        label={t("yourListing")}
        size={size}
        className={className}
      />
    );
  }
  return <StatusBadge status={kind} size={size} className={className} />;
}

export function DraftStamp({ size = "sm" }: { size?: "xs" | "sm" }) {
  const t = useTranslations("item.edit");
  return <StatusBadge variant="draft" label={t("statusDraft")} size={size} />;
}

export function LotClosing({
  endDate,
  ended,
}: {
  endDate: string | null;
  ended: boolean;
}) {
  const t = useTranslations("status");
  const { formatShortDate } = useFormatters();
  if (!endDate) return null;

  if (ended) {
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5 text-closed">
        <span
          className="icon-[tabler--flag] size-4 shrink-0"
          aria-hidden="true"
        ></span>
        <span className="truncate">
          {t("ended")} {formatShortDate(endDate)}
        </span>
      </span>
    );
  }

  return (
    <time
      dateTime={endDate}
      className="inline-flex min-w-0 items-center gap-1.5 font-bold text-marker"
    >
      <span
        className="icon-[tabler--clock] size-4 shrink-0"
        aria-hidden="true"
      ></span>
      <span className="truncate">{formatShortDate(endDate)}</span>
    </time>
  );
}

export function LotEditLink({
  href,
  itemName,
  className,
}: {
  href: string;
  itemName: string;
  className: string;
}) {
  const t = useTranslations("item.card");
  const label = t("editLabel", { name: itemName });
  return (
    <Link
      href={href}
      className={`btn btn-sm btn-square z-[3] border-base-content/15 bg-base-100 text-base-content shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pen pointer-coarse:size-11 ${className}`}
      aria-label={label}
      title={label}
    >
      <span className="icon-[tabler--pencil] size-4" aria-hidden="true"></span>
    </Link>
  );
}

export function LotBidCount({ count }: { count: number }) {
  const t = useTranslations("item.card");
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <span className="icon-[tabler--gavel] size-4" aria-hidden="true"></span>
      {t("bidsCount", { count })}
    </span>
  );
}

function LotPhoto({
  item,
  ended,
  stamp,
  children,
}: {
  item: LotItem;
  ended: boolean;
  stamp: LotStampKind | null;
  children?: ReactNode;
}) {
  return (
    <figure className="relative -mx-[18px] mt-3.5 aspect-[16/10] overflow-hidden bg-base-200">
      {item.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumbnailUrl}
          alt={item.name}
          loading="lazy"
          className={`size-full object-cover transition-transform duration-[600ms] ease-paper group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
            ended ? "opacity-75 grayscale" : ""
          }`}
        />
      ) : (
        <span className="grid size-full place-items-center">
          <span
            className="icon-[tabler--photo] size-12 text-base-content/20"
            aria-hidden="true"
          ></span>
        </span>
      )}
      {stamp && (
        <LotStamp
          kind={stamp}
          className="pointer-events-none absolute left-3 top-3 z-[2]"
        />
      )}
      {children}
    </figure>
  );
}

export function ItemCard({
  item,
  auctionId,
  auctionEndDate,
  userId,
  isAdmin,
  index,
  glowKey,
  resolveCurrencyProfile,
}: LotCardProps) {
  const lot = lotView({ item, auctionId, auctionEndDate, userId, isAdmin });

  return (
    <TicketShadow
      as="li"
      deferPaint={index >= 6}
      className={`group ${lotCardFocusRingClass}`}
    >
      <Ticket
        as="article"
        cut="card"
        tearFromBottom={TEAR_FROM_BOTTOM}
        glowKey={glowKey}
        className="flex flex-col px-[18px] pt-[18px]"
      >
        <div className="mt-1 flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1">
          {lot.isDraft ? (
            <DraftStamp />
          ) : (
            <LotMarker number={item.lotNumber} index={index} />
          )}
          <h3 className="line-clamp-2 min-w-0 flex-1 basis-32 text-base font-extrabold leading-[1.22] tracking-[-0.01em] wrap-break-word">
            <Link href={lot.itemHref} className={lotTitleLinkClass}>
              {item.name}
            </Link>
          </h3>
        </div>
        <LotPhoto item={item} ended={lot.ended} stamp={lot.stamp}>
          {lot.canEdit && (
            <LotEditLink
              href={lot.editHref}
              itemName={item.name}
              className="absolute right-3 top-3 opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
            />
          )}
        </LotPhoto>
        <p className="mt-3 line-clamp-2 min-h-[2.4375rem] grow text-[0.8125rem] leading-[1.5] text-ink-3">
          {item.description ? stripHtmlTags(item.description) : null}
        </p>
        <Ticket.Tear />
        <BidLadder
          lines={item.lastBids}
          startingBid={item.startingBid}
          currencySymbol={item.currency.symbol}
          currencyCode={item.currencyCode}
          resolveCurrencyProfile={resolveCurrencyProfile}
          standing={lot.standing}
        />
        <div className="flex h-[2.875rem] items-center justify-between gap-2.5 text-[0.8125rem] font-semibold leading-5 text-ink-3">
          <LotBidCount count={item._count.bids} />
          <LotClosing endDate={lot.endDate} ended={lot.ended} />
        </div>
      </Ticket>
    </TicketShadow>
  );
}
