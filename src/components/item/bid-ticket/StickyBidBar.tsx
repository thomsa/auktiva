import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";

export interface StickyBidBarProps {
  form: HTMLElement | null;
  focusField: () => void;
  currentAmount: string;
  minimumLabel: string;
  isLeading: boolean;
  suspended: boolean;
}

const FORM_VISIBLE_RATIO = 0.4;

function useFormInView(form: HTMLElement | null): boolean {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (!form || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        setInView(
          entry.isIntersecting && entry.intersectionRatio >= FORM_VISIBLE_RATIO,
        ),
      { root: null, threshold: [0, FORM_VISIBLE_RATIO] },
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, [form]);

  return inView;
}

export function StickyBidBar({
  form,
  focusField,
  currentAmount,
  minimumLabel,
  isLeading,
  suspended,
}: StickyBidBarProps) {
  const t = useTranslations("item.bid");
  const reducedMotion = useReducedMotion();
  const hidden = useFormInView(form) || suspended;

  const jumpToForm = () => {
    focusField();
    form?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "center",
    });
  };

  return (
    <div
      className={`bid-bar ${hidden ? "is-away" : ""}`}
      aria-hidden={hidden || undefined}
      inert={hidden}
    >
      <div className="min-w-[8rem] flex-1">
        <p className="text-xs font-semibold text-ink-3">
          {isLeading ? t("barLabelLeading") : t("barLabel")}
        </p>
        <p
          className={`truncate text-[1.375rem] font-black leading-tight tracking-[-0.02em] tabular-nums ${isLeading ? "text-success" : "text-pen"}`}
        >
          {currentAmount}
        </p>
      </div>
      <button
        type="button"
        onClick={jumpToForm}
        className="btn btn-primary ml-auto h-auto min-h-[2.875rem] shrink-0 gap-2 py-2"
      >
        <span className="icon-[tabler--gavel] size-5" aria-hidden="true"></span>
        {t("barCta", { amount: minimumLabel })}
      </button>
    </div>
  );
}
