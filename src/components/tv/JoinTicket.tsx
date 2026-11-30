import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Ticket, TicketShadow } from "@/components/paper";

interface JoinTicketProps {
  titleId: string;
}

function subscribeToNothing() {
  return () => {};
}

function browserHost() {
  return window.location.host;
}

function serverHost() {
  return "";
}

function useSiteHost() {
  return useSyncExternalStore(subscribeToNothing, browserHost, serverHost);
}

export function JoinTicket({ titleId }: JoinTicketProps) {
  const t = useTranslations("auction.tv");
  const host = useSiteHost();

  return (
    <TicketShadow className="tv-ticket-shadow">
      <Ticket cut="card" className="tv-ticket tv-join">
        <span
          className="icon-[tabler--device-mobile] tv-join-icon"
          aria-hidden="true"
        ></span>
        <h2 id={titleId} className="tv-join-title">
          {t("joinTitle")}
        </h2>
        <p className="tv-join-host">{host}</p>
        <p className="tv-join-hint">{t("joinHint")}</p>
      </Ticket>
    </TicketShadow>
  );
}
