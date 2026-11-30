import Link from "next/link";
import { useTranslations } from "next-intl";
import { isAuctionEnded } from "@/utils/auction-helpers";
import { useFormatters } from "@/i18n";
import { stripHtmlTags } from "@/components/ui/rich-text-editor";
import { StatusBadge } from "@/components/common/StatusBadge";

interface AuctionCardProps {
  auction: {
    id: string;
    name: string;
    description: string | null;
    endDate: string | null;
    role: string;
    thumbnailUrl: string | null;
    _count: {
      items: number;
      members: number;
    };
  };
}

const TRANSLATED_ROLES = [
  "admin",
  "creator",
  "bidder",
  "owner",
  "open",
  "left",
];

function useRoleLabel(role: string) {
  const tRoles = useTranslations("auction.roles");
  const roleKey = role.toLowerCase();
  if (!TRANSLATED_ROLES.includes(roleKey)) return role;
  return tRoles(roleKey === "owner" ? "admin" : roleKey);
}

export function AuctionCard({ auction }: AuctionCardProps) {
  const t = useTranslations("auction.card");
  const { formatShortDate } = useFormatters();
  const roleLabel = useRoleLabel(auction.role);
  const isLeft = auction.role.toLowerCase() === "left";
  const ended = isAuctionEnded(auction.endDate);
  const href = ended
    ? `/auctions/${auction.id}/results`
    : `/auctions/${auction.id}`;

  return (
    <Link
      href={href}
      className={`dash-card ${ended ? "dash-card--ended" : ""}`}
    >
      <span className="dash-card-photo block">
        {auction.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={auction.thumbnailUrl} alt="" loading="lazy" />
        ) : (
          <span className="dash-card-fallback">
            <span
              aria-hidden="true"
              className="icon-[tabler--gavel] size-12"
            ></span>
          </span>
        )}
        <StatusBadge
          variant="role"
          label={
            isLeft ? (
              <>
                <span
                  aria-hidden="true"
                  className="icon-[tabler--logout] size-[13px] shrink-0"
                ></span>
                {roleLabel}
              </>
            ) : (
              roleLabel
            )
          }
          className={`dash-card-stamp dash-card-stamp--role ${isLeft ? "dash-card-stamp--left" : ""}`}
        />
        {ended && (
          <StatusBadge
            status="ended"
            label={t("ended")}
            className="dash-card-stamp dash-card-stamp--ended"
          />
        )}
      </span>
      <span className="dash-card-body block">
        <h3 className="dash-card-title">{auction.name}</h3>
        {auction.description && (
          <span className="dash-card-description">
            {stripHtmlTags(auction.description)}
          </span>
        )}
      </span>
      <span className="dash-card-foot">
        <span>
          <span
            aria-hidden="true"
            className="icon-[tabler--list-numbers] size-4"
          ></span>
          {auction._count.items}
          <span className="sr-only">{` ${t("items")}`}</span>
        </span>
        <span>
          <span
            aria-hidden="true"
            className="icon-[tabler--users] size-4"
          ></span>
          {auction._count.members}
          <span className="sr-only">{` ${t("members")}`}</span>
        </span>
        {auction.endDate && (
          <span
            className={`dash-card-closing ${ended ? "dash-card-closing--ended" : ""}`}
          >
            {!ended && (
              <span
                aria-hidden="true"
                className="icon-[tabler--clock] size-4"
              ></span>
            )}
            {ended ? t("ended") : t("ends")} {formatShortDate(auction.endDate)}
          </span>
        )}
      </span>
    </Link>
  );
}
