import {
  type CSSProperties,
  type HTMLAttributes,
  useEffect,
  useState,
} from "react";
import { usePrefersReducedMotion } from "@/components/seasonal/useSeason";
import { joinClasses } from "./join-classes";

type TicketElement = "article" | "div" | "li" | "section";

type TicketCut = "card" | "flat";

interface TicketProps extends HTMLAttributes<HTMLElement> {
  as?: TicketElement;
  cut: TicketCut;
  tearFromBottom?: string | "measure";
  glowKey?: string | null;
}

interface GlowState {
  key: string | null;
  active: boolean;
}

function offsetTopWithin(element: HTMLElement, ancestor: HTMLElement) {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== ancestor) {
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return node === ancestor ? top : null;
}

function measureTearCentre(ticket: HTMLElement): number | null {
  const tear = ticket.querySelector<HTMLElement>(".tear");
  if (!tear) {
    return null;
  }
  const top = offsetTopWithin(tear, ticket);
  return top === null ? null : top + tear.offsetHeight / 2;
}

function useMeasuredTear(enabled: boolean) {
  const [ticket, setTicket] = useState<HTMLElement | null>(null);
  const [tearY, setTearY] = useState<number | null>(null);

  useEffect(() => {
    if (!enabled || !ticket) {
      return;
    }
    const observer = new ResizeObserver(() => {
      setTearY(measureTearCentre(ticket));
    });
    observer.observe(ticket);
    ticket.querySelectorAll(".tear").forEach((tear) => observer.observe(tear));
    return () => observer.disconnect();
  }, [enabled, ticket]);

  return { setTicket, tearY: enabled ? tearY : null };
}

function useGlow(glowKey: string | null | undefined) {
  const reducedMotion = usePrefersReducedMotion();
  const key = glowKey ?? null;
  const [glow, setGlow] = useState<GlowState>({ key, active: false });

  if (glow.key !== key) {
    setGlow({ key, active: key !== null && !reducedMotion });
  }

  const endGlow = () => setGlow((current) => ({ ...current, active: false }));

  return { glowing: glow.active && !reducedMotion, glowId: glow.key, endGlow };
}

function tearStyle(
  cut: TicketCut,
  tearFromBottom: string | undefined,
  measuredTearY: number | null,
): CSSProperties | undefined {
  if (cut !== "card") {
    return undefined;
  }
  if (tearFromBottom === "measure") {
    return measuredTearY === null
      ? undefined
      : ({ "--tear-y": `${measuredTearY}px` } as CSSProperties);
  }
  if (tearFromBottom) {
    return {
      "--tear-y": `calc(100% - (${tearFromBottom}))`,
    } as CSSProperties;
  }
  return undefined;
}

export function Ticket({
  as: Element = "div",
  cut,
  tearFromBottom,
  glowKey,
  className,
  style,
  children,
  ...rest
}: TicketProps) {
  const { setTicket, tearY } = useMeasuredTear(
    cut === "card" && tearFromBottom === "measure",
  );
  const { glowing, glowId, endGlow } = useGlow(glowKey);
  const notchStyle = tearStyle(cut, tearFromBottom, tearY);

  return (
    <Element
      {...rest}
      ref={setTicket}
      className={joinClasses("paper ticket", `ticket--${cut}`, className)}
      data-notched={notchStyle ? "" : undefined}
      style={notchStyle ? { ...style, ...notchStyle } : style}
    >
      {glowing && (
        <span
          key={glowId}
          className="ticket-glow"
          aria-hidden="true"
          onAnimationEnd={endGlow}
        />
      )}
      {children}
    </Element>
  );
}

function TicketTear({ className }: { className?: string }) {
  return <div className={joinClasses("tear", className)} aria-hidden="true" />;
}

Ticket.Tear = TicketTear;
