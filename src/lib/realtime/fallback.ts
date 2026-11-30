import { POLLING_INTERVALS } from "@/hooks/ui/usePollingInterval";

export interface RealtimeSWRConfig {
  refreshInterval: number;
  revalidateOnFocus: boolean;
  revalidateOnReconnect: boolean;
  revalidateIfStale: boolean;
}

export function resolveRealtimeSWRConfig({
  isEnabled,
  isConnected,
  baseInterval,
}: {
  isEnabled: boolean;
  isConnected: boolean;
  baseInterval: number;
}): RealtimeSWRConfig {
  const live = isEnabled && isConnected;

  return {
    refreshInterval: live ? 0 : baseInterval,
    revalidateOnFocus: !live,
    revalidateOnReconnect: !live,
    revalidateIfStale: isEnabled && !isConnected,
  };
}

export const AUCTION_LIVE_REFRESH_INTERVAL = POLLING_INTERVALS.low;

export function resolveAuctionPageRefresh(
  {
    isEnabled,
    isConnected,
    isHidden = false,
  }: { isEnabled: boolean; isConnected: boolean; isHidden?: boolean },
  baseInterval: number,
): RealtimeSWRConfig {
  const live = isEnabled && isConnected;
  const config = resolveRealtimeSWRConfig({
    isEnabled,
    isConnected,
    baseInterval,
  });
  const interval = live ? AUCTION_LIVE_REFRESH_INTERVAL : baseInterval;

  return { ...config, refreshInterval: isHidden ? 0 : interval };
}
