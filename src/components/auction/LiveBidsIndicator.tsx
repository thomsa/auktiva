import { useEffect, useState } from "react";
import type { Channel } from "pusher-js";
import { useTranslations } from "next-intl";
import { useRealtimeStatus } from "@/hooks/realtime";

type LivePhase = "connected" | "connecting" | "paused";

export const LIVE_CONNECTING_GRACE_MS = 8000;

interface LiveBidsIndicatorProps {
  channel: Channel | null;
  className?: string;
}

const PHASE_STYLE: Record<LivePhase, { text: string; dot: string }> = {
  connected: {
    text: "text-success",
    dot: "bg-success shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-success)_18%,transparent)]",
  },
  connecting: { text: "text-ink-3", dot: "bg-base-content/40" },
  paused: { text: "text-ink-3", dot: "bg-warning" },
};

function useLivePhase(isEnabled: boolean, isConnected: boolean): LivePhase {
  const [graceOver, setGraceOver] = useState(false);
  const [lastConnected, setLastConnected] = useState(isConnected);

  if (lastConnected !== isConnected) {
    setLastConnected(isConnected);
    setGraceOver(false);
  }

  useEffect(() => {
    if (!isEnabled || isConnected) return;
    const timer = window.setTimeout(
      () => setGraceOver(true),
      LIVE_CONNECTING_GRACE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [isEnabled, isConnected]);

  if (isConnected) return "connected";
  return graceOver ? "paused" : "connecting";
}

export function LiveBidsIndicator({
  channel,
  className = "",
}: LiveBidsIndicatorProps) {
  const t = useTranslations("auction.live");
  const { isEnabled, isConnected } = useRealtimeStatus(channel);
  const phase = useLivePhase(isEnabled, isConnected);

  if (!isEnabled) return null;

  const style = PHASE_STYLE[phase];
  return (
    <p
      role="status"
      className={`inline-flex min-w-0 items-center gap-2 text-[0.8125rem] font-bold leading-5 ${style.text} ${className}`}
    >
      <span
        className={`size-2 shrink-0 rounded-full ${style.dot}`}
        aria-hidden="true"
      ></span>
      <span className="min-w-0">{t(phase)}</span>
    </p>
  );
}
