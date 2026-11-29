import type { HTMLAttributes } from "react";
import { joinClasses } from "./join-classes";

type TicketShadowElement = "div" | "li";

interface TicketShadowProps extends HTMLAttributes<HTMLElement> {
  as?: TicketShadowElement;
  deferPaint?: boolean;
}

export function TicketShadow({
  as: Element = "div",
  deferPaint = false,
  className,
  children,
  ...rest
}: TicketShadowProps) {
  return (
    <Element
      {...rest}
      className={joinClasses(
        "ticket-shadow",
        deferPaint && "ticket-shadow--defer",
        className,
      )}
    >
      {children}
    </Element>
  );
}
