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
      <span className="text-[0.8125rem] font-semibold text-ink-3">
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
    <li className="group">
      <Ticket
        as="article"
        cut="flat"
        glowKey={glowKey}
        className={`grid items-center border-b border-hair group-last:border-b-0 gap-x-3 gap-y-1.5 rounded-none px-4 py-3 -outline-offset-2 outline-pen has-[.lot-link:focus-visible]:outline-2 sm:gap-x-4 ${
          lot.canEdit
            ? "grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,14rem)_auto_auto]"
            : "grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,14rem)_auto]"
        }`}
      >
        <figure className="row-span-2 size-18 overflow-hidden rounded-[4px] bg-base-200 sm:row-span-1">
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
        <div
          className={`col-start-2 row-start-1 flex min-w-0 items-center gap-2.5 ${
            lot.canEdit ? "" : "col-span-2 sm:col-span-1"
          }`}
        >
          {lot.isDraft ? (
            <DraftStamp size="xs" />
          ) : (
            <LotMarker number={item.lotNumber} index={index} />
          )}
          <h3 className="line-clamp-2 min-w-0 text-[0.9375rem] font-extrabold leading-[1.25] tracking-[-0.01em]">
            <Link href={lot.itemHref} className={lotTitleLinkClass}>
              {item.name}
            </Link>
          </h3>
        </div>
        <div className="col-start-2 row-start-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] font-semibold leading-5 text-ink-3 sm:col-start-3 sm:row-start-1">
          {lot.stamp && <LotStamp kind={lot.stamp} size="xs" />}
          <LotBidCount count={item._count.bids} />
          <LotClosing endDate={lot.endDate} ended={lot.ended} />
        </div>
        <div className="col-start-3 row-start-2 justify-self-end text-right sm:col-start-4 sm:row-start-1">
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
            className="relative col-start-3 row-start-1 justify-self-end sm:col-start-5"
          />
        )}
      </Ticket>
    </li>
  );
}
