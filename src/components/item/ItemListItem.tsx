import Link from "next/link";
import { useTranslations } from "next-intl";
import { LotMarker, Ticket, type LadderStanding } from "@/components/paper";
import { formatAuctionBidDisplay } from "@/lib/currency-display";
import {
  DraftStamp,
  LotBidCount,
  LotClosing,
  LotEditLink,
  LotStamp,
  lotTitleLinkClass,
  lotView,
  type LotCardProps,
  type LotItem,
  type ResolveCurrencyProfile,
} from "./ItemCard";

const STANDING_AMOUNT_CLASS: Record<"leading" | "outbid", string> = {
  leading: "text-success",
  outbid: "text-warning",
};

function formatCurrentBid(
  item: LotItem,
  resolveCurrencyProfile: ResolveCurrencyProfile | undefined,
): string | null {
  const current = item.lastBids[0];
  if (current) {
    return formatAuctionBidDisplay({
      amount: current.amount,
      enteredRepresentation: current.enteredRepresentation,
      profile: current.currencyProfileId
        ? (resolveCurrencyProfile?.(current.currencyProfileId) ?? null)
        : null,
      fallbackSymbol: item.currency.symbol,
    });
  }
  if (item.currentBid === null) return null;
  return formatAuctionBidDisplay({
    amount: item.currentBid,
    fallbackSymbol: item.currency.symbol,
  });
}

function CurrentBid({
  item,
  standing,
  resolveCurrencyProfile,
}: {
  item: LotItem;
  standing: LadderStanding;
  resolveCurrencyProfile: ResolveCurrencyProfile | undefined;
}) {
  const t = useTranslations("common.ladder");
  const amount = formatCurrentBid(item, resolveCurrencyProfile);

  if (amount === null) {
    return (
      <span className="text-[0.8125rem] font-semibold text-ink-3 @min-[40rem]:inline-block @min-[40rem]:max-w-36">
        {t("startingBid", {
          amount: formatAuctionBidDisplay({
            amount: item.startingBid,
            fallbackSymbol: item.currency.symbol,
          }),
        })}
      </span>
    );
  }

  return (
    <span
      className={`text-lg font-black leading-tight tracking-[-0.02em] tabular-nums lining-nums ${
        standing ? STANDING_AMOUNT_CLASS[standing] : "text-pen"
      }`}
    >
      {amount}
    </span>
  );
}

const ROW_COLUMNS = {
  withEdit:
    "@min-[40rem]:grid-cols-[4.5rem_minmax(9rem,3fr)_minmax(8rem,2fr)_auto_auto]",
  withoutEdit:
    "@min-[40rem]:grid-cols-[4.5rem_minmax(9rem,3fr)_minmax(8rem,2fr)_auto]",
};

export function ItemListItem({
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
    <li className="group @container">
      <Ticket
        as="article"
        cut="flat"
        glowKey={glowKey}
        className={`grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 rounded-none border-b border-hair px-4 py-3 -outline-offset-2 outline-pen group-last:border-b-0 has-[.lot-link:focus-visible]:outline-2 @min-[40rem]:gap-x-4 ${
          lot.canEdit ? ROW_COLUMNS.withEdit : ROW_COLUMNS.withoutEdit
        }`}
      >
        <figure className="row-span-3 size-18 self-start overflow-hidden rounded-[4px] bg-base-200 @min-[40rem]:row-span-1 @min-[40rem]:self-center">
          {item.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.thumbnailUrl}
              alt={item.name}
              loading="lazy"
              className={`size-full object-cover ${
                lot.ended ? "opacity-75 grayscale" : ""
              }`}
            />
          ) : (
            <span className="grid size-full place-items-center">
              <span
                className="icon-[tabler--photo] size-6 text-base-content/20"
                aria-hidden="true"
              ></span>
            </span>
          )}
        </figure>
        <div className="col-start-2 row-start-1 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
          {lot.isDraft ? (
            <DraftStamp size="xs" />
          ) : (
            <LotMarker number={item.lotNumber} index={index} />
          )}
          <h3 className="line-clamp-2 min-w-0 flex-1 basis-24 text-[0.9375rem] font-extrabold leading-[1.25] tracking-[-0.01em] wrap-break-word">
            <Link href={lot.itemHref} className={lotTitleLinkClass}>
              {item.name}
            </Link>
          </h3>
        </div>
        <div className="col-start-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] font-semibold leading-5 text-ink-3 @min-[40rem]:col-start-3 @min-[40rem]:row-start-1">
          {lot.stamp && <LotStamp kind={lot.stamp} size="xs" />}
          <LotBidCount count={item._count.bids} />
          <LotClosing endDate={lot.endDate} ended={lot.ended} />
        </div>
        <div className="col-start-2 row-start-3 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 @min-[40rem]:contents">
          <div className="min-w-0 @min-[40rem]:col-start-4 @min-[40rem]:row-start-1 @min-[40rem]:justify-self-end @min-[40rem]:text-right">
            <CurrentBid
              item={item}
              standing={lot.standing}
              resolveCurrencyProfile={resolveCurrencyProfile}
            />
          </div>
          {lot.canEdit && (
            <LotEditLink
              href={lot.editHref}
              itemName={item.name}
              className="relative ms-auto @min-[40rem]:col-start-5 @min-[40rem]:row-start-1"
            />
          )}
        </div>
      </Ticket>
    </li>
  );
}
