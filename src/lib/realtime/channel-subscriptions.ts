export interface ChannelSubscriptionDriver {
  open: (channelName: string) => void;
  close: (channelName: string) => void;
  defer: (task: () => void) => void;
}

export interface ChannelSubscriptions {
  hold: (channelName: string) => () => void;
  holderCount: (channelName: string) => number;
}

export function createChannelSubscriptions(
  driver: ChannelSubscriptionDriver,
): ChannelSubscriptions {
  const holders = new Map<string, number>();

  const holderCount = (channelName: string) => holders.get(channelName) ?? 0;

  const closeIfUnheld = (channelName: string) => {
    if (holderCount(channelName) === 0) driver.close(channelName);
  };

  const hold = (channelName: string) => {
    holders.set(channelName, holderCount(channelName) + 1);
    driver.open(channelName);

    let released = false;
    return () => {
      if (released) return;
      released = true;
      const remaining = holderCount(channelName) - 1;
      if (remaining > 0) {
        holders.set(channelName, remaining);
        return;
      }
      holders.delete(channelName);
      driver.defer(() => closeIfUnheld(channelName));
    };
  };

  return { hold, holderCount };
}
