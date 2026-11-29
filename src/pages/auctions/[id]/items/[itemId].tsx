import { useState, useCallback } from "react";
import Link from "next/link";
import { getMessages, Locale } from "@/i18n";
import { Navbar } from "@/components/layout/navbar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import {
  ChristmasFlake,
  ChristmasScene,
} from "@/components/seasonal/ChristmasDecor";
import { ItemsSidebar, SidebarItem } from "@/components/item/ItemsSidebar";
import { DiscussionSection } from "@/components/item/DiscussionSection";
import { AuctionAccessLost } from "@/components/auction/AuctionAccessLost";
import { Button } from "@/components/ui/button";
import { RichTextRenderer } from "@/components/ui/rich-text-editor";
import { useToast } from "@/components/ui/toast";
import { useCurrentItemGuard, usePollingInterval } from "@/hooks/ui";
import {
  useAuctionChannelKey,
  useItemChannel,
  useEvent,
  useOnChannelChange,
  useOnRealtimeReconnect,
  useRealtimeSWRConfig,
  Channels,
  Events,
} from "@/hooks/realtime";
import type { BidNewEvent } from "@/lib/realtime/events";
import {
  applyBidNewEvent,
  createBidRevalidationTracker,
} from "@/lib/realtime/bid-merge";
import { withAuth } from "@/lib/auth/withAuth";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { useFormatter, useTranslations } from "next-intl";
import * as auctionService from "@/lib/services/auction.service";
import * as itemService from "@/lib/services/item.service";
import * as userService from "@/lib/services/user.service";
import { formatAuctionBidDisplay } from "@/lib/currency-display";
import { isResultItemEnded } from "@/lib/results-summary";
import { withViewedItemState } from "@/lib/item-sidebar";

interface Bid {
  id: string;
  amount: number;
  normalizedAmount: number | null;
  enteredRepresentation: unknown;
  currencyProfile: {
    id: string;
    symbol: string;
    inputMode: "SCALAR" | "DENOMINATION";
    fractionMode: "INTEGER_ONLY" | "DECIMAL";
    precision: number;
    denominationConfig: unknown;
  } | null;
  createdAt: string;
  isAnonymous: boolean;
  user: {
    id: string;
    name: string | null;
  } | null; // null if anonymous to viewer
}

interface Discussion {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  parentId: string | null;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
  replies: Discussion[];
}

interface ItemDetailProps {
  user: {
    id: string;
    name: string | null;
    email: string;
  };
  auction: {
    id: string;
    name: string;
    bidderVisibility: string;
    /** Ends items that have no end date of their own. */
    endDate: string | null;
    /** Current realtime channel key; only members receive it. */
    channelKey: string;
  };
  auctionItems: SidebarItem[];
  itemSidebarCollapsed: boolean;
  item: {
    id: string;
    name: string;
    description: string | null;
    currencyCode: string;
    currency: {
      code: string;
      name: string;
      symbol: string;
    };
    startingBid: number;
    minBidIncrement: number;
    currentBid: number | null;
    highestBidderId: string | null;
    bidderAnonymous: boolean;
    endDate: string | null;
    createdAt: string;
    isPublished: boolean;
    discussionsEnabled: boolean;
    antiSnipeEnabled: boolean;
    antiSnipeThresholdSeconds: number;
    antiSnipeExtensionSeconds: number;
    creator: {
      id: string;
      name: string | null;
      email: string;
    };
  };
  bids: Bid[];
  discussions: Discussion[];
  isHighestBidder: boolean;
  canBid: boolean;
  canEdit: boolean;
  isItemOwner: boolean;
  isOwnerOrAdmin: boolean;
  winnerEmail: string | null;
  images: Array<{
    id: string;
    url: string;
    publicUrl: string;
    order: number;
  }>;
}

interface ItemResponse {
  item: ItemDetailProps["item"];
  bids: Bid[];
}

interface AuctionCurrencyProfile {
  id: string;
  code: string;
  name: string;
  symbol: string;
  inputMode: "SCALAR" | "DENOMINATION";
  fractionMode: "INTEGER_ONLY" | "DECIMAL";
  precision: number;
  denominationConfig: unknown;
  isBase: boolean;
  isArchived: boolean;
}

interface AuctionCurrencyContextResponse {
  currencies: AuctionCurrencyProfile[];
  baseCurrency: AuctionCurrencyProfile | null;
}

export default function ItemDetailPage({
  user,
  auction,
  auctionItems,
  itemSidebarCollapsed: initialSidebarCollapsed,
  item: initialItem,
  bids: initialBids,
  discussions: initialDiscussions,
  canBid,
  canEdit,
  isItemOwner,
  isOwnerOrAdmin,
  winnerEmail,
  images,
}: ItemDetailProps) {
  const t = useTranslations("item");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const tTime = useTranslations("time");
  const tErrors = useTranslations("errors");
  const tAuction = useTranslations("auction");
  const tEdit = useTranslations("item.edit");
  const { showToast } = useToast();
  const format = useFormatter();
  const isCurrentItem = useCurrentItemGuard(initialItem.id);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [bidAmount, setBidAmount] = useState("");
  const [selectedCurrencyProfileId, setSelectedCurrencyProfileId] =
    useState<string>("");
  const [denominationBid, setDenominationBid] = useState<
    Record<string, string>
  >({});
  const [bidAsAnonymous, setBidAsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    initialSidebarCollapsed,
  );
  const [showEndModal, setShowEndModal] = useState(false);
  const [isEndingItem, setIsEndingItem] = useState(false);

  // Check if item has ended (use initialItem for initial polling config)
  const initialIsEnded = isResultItemEnded(
    initialItem.endDate,
    auction.endDate,
  );

  // Use critical priority for active bidding, pauses when tab hidden
  const baseRefreshInterval = usePollingInterval({
    priority: "critical",
    disabled: !!initialIsEnded,
  });

  // The auction's channel key follows rotations (a member lost access). When
  // this viewer is the one who lost access, the page stops fetching and
  // shows why.
  const realtimeAccess = useAuctionChannelKey(
    auction.id,
    auction.channelKey,
    (channelKey) => Channels.item(initialItem.id, channelKey),
  );
  const { accessLost, markAccessLost } = realtimeAccess;
  const itemChannel = useItemChannel(initialItem.id, realtimeAccess.channelKey);

  // Get SWR config based on realtime connection status
  // When realtime is connected: disables polling (updates come via WebSocket)
  // When realtime is disconnected: falls back to polling
  const swrConfig = useRealtimeSWRConfig(baseRefreshInterval, itemChannel);

  // A 403 means the viewer is no longer a member of the auction.
  const handleFetchError = useCallback(
    (fetchError: { status?: number }) => {
      if (fetchError?.status === 403) markAccessLost();
    },
    [markAccessLost],
  );

  // Live bids that still need the item API: a currency profile this page
  // could not resolve yet, or a hidden bidder this viewer may know more about.
  const [bidRevalidation, setBidRevalidation] = useState(
    createBidRevalidationTracker,
  );

  // The page stays mounted when the sidebar or a notification moves to
  // another item, so the state that belongs to one item starts fresh: a bid
  // typed for one item must never be sent for the next. The auction-wide
  // access state follows the auction id in useAuctionChannelKey.
  const [stateItemId, setStateItemId] = useState(initialItem.id);
  if (stateItemId !== initialItem.id) {
    setStateItemId(initialItem.id);
    setSelectedImageIndex(0);
    setBidAmount("");
    setSelectedCurrencyProfileId("");
    setDenominationBid({});
    setBidAsAnonymous(false);
    setError(null);
    setIsLoading(false);
    setShowEndModal(false);
    setIsEndingItem(false);
    setBidRevalidation(createBidRevalidationTracker());
  }

  // Fetch latest item data with SWR
  const { data, mutate } = useSWR<ItemResponse>(
    accessLost ? null : `/api/auctions/${auction.id}/items/${initialItem.id}`,
    fetcher,
    {
      fallbackData: { item: initialItem, bids: initialBids },
      refreshInterval: swrConfig.refreshInterval,
      revalidateOnFocus: swrConfig.revalidateOnFocus,
      revalidateOnReconnect: swrConfig.revalidateOnReconnect,
      revalidateIfStale: swrConfig.revalidateIfStale,
      // SWR reports success only for a fetch no later mutation overlapped,
      // so its bids include every bid merged from realtime events so far.
      onSuccess: bidRevalidation.settle,
      onError: handleFetchError,
    },
  );
  useOnRealtimeReconnect(itemChannel, mutate);
  // After a key rotation, catch up once on the new channel.
  useOnChannelChange(itemChannel, mutate);

  const { data: currencyContext } = useSWR<AuctionCurrencyContextResponse>(
    accessLost ? null : `/api/auctions/${auction.id}/currencies`,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
      onError: handleFetchError,
    },
  );

  // Handle realtime bid events - optimistically update UI with event data
  const currencyProfiles = currencyContext?.currencies;
  const handleNewBid = useCallback(
    (event: BidNewEvent) => {
      void mutate(
        (cached) => {
          // SWR renders fallbackData before storing a response in its cache.
          const current = cached ?? { item: initialItem, bids: initialBids };
          const result = applyBidNewEvent(current, event, currencyProfiles);
          bidRevalidation.record(result);
          return result.state;
        },
        {
          // SWR asks after applying the update above. While a bid still lacks
          // its currency profile or hides its bidder, every bid mutation
          // refetches, because SWR drops a refetch that a newer mutation
          // overlaps.
          revalidate: bidRevalidation.shouldRevalidate,
        },
      );
    },
    [bidRevalidation, currencyProfiles, initialBids, initialItem, mutate],
  );

  useEvent(itemChannel, Events.BID_NEW, handleNewBid);

  const item = data?.item ?? initialItem;
  const bids: Bid[] = data?.bids ?? initialBids;
  const availableCurrencyProfiles =
    currencyContext?.currencies.filter((profile) => !profile.isArchived) ?? [];

  const selectedCurrencyProfile =
    availableCurrencyProfiles.find(
      (profile) => profile.id === selectedCurrencyProfileId,
    ) ??
    currencyContext?.baseCurrency ??
    availableCurrencyProfiles[0] ??
    null;

  const denominationComponents = (() => {
    if (
      !selectedCurrencyProfile ||
      selectedCurrencyProfile.inputMode !== "DENOMINATION"
    ) {
      return [] as Array<{ key: string; label: string }>;
    }

    const rawConfig = selectedCurrencyProfile.denominationConfig;
    let parsedConfig: unknown = rawConfig;
    if (typeof rawConfig === "string") {
      try {
        parsedConfig = JSON.parse(rawConfig);
      } catch {
        parsedConfig = null;
      }
    }

    const components =
      parsedConfig && typeof parsedConfig === "object"
        ? (parsedConfig as { components?: unknown }).components
        : null;

    if (!Array.isArray(components)) {
      return [] as Array<{ key: string; label: string }>;
    }

    return components
      .filter(
        (component): component is { key: string; label?: string } =>
          typeof component === "object" &&
          component !== null &&
          typeof (component as { key?: unknown }).key === "string",
      )
      .map((component) => ({
        key: component.key,
        label: component.label || component.key,
      }));
  })();

  const isHighestBidder = item.highestBidderId === user.id;

  // Use item from SWR data so it updates after ending. Items without their
  // own end date end with the auction (same rule as placing a bid).
  const isEnded = isResultItemEnded(item.endDate, auction.endDate);

  const minBid = item.currentBid
    ? item.currentBid + item.minBidIncrement
    : item.startingBid;

  const formatEndDate = (dateStr: string) =>
    format.dateTime(new Date(dateStr), {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatBidTime = (dateStr: string) =>
    format.dateTime(new Date(dateStr), {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const sidebarItems = withViewedItemState(auctionItems, item, user.id);

  const handleBid = async (e: React.FormEvent) => {
    e.preventDefault();
    const requestItemId = item.id;
    setError(null);
    setIsLoading(true);

    const isDenominationMode =
      selectedCurrencyProfile?.inputMode === "DENOMINATION" &&
      denominationComponents.length > 0;

    const amount = isDenominationMode ? NaN : parseFloat(bidAmount);

    const enteredRepresentation = isDenominationMode
      ? {
          components: denominationComponents.reduce<Record<string, number>>(
            (acc, component) => {
              const raw = denominationBid[component.key];
              const parsed = raw ? Number(raw) : 0;
              acc[component.key] = Number.isFinite(parsed) ? parsed : 0;
              return acc;
            },
            {},
          ),
        }
      : undefined;

    if (isDenominationMode) {
      const totalInput = Object.values(
        enteredRepresentation?.components ?? {},
      ).reduce((sum, value) => sum + value, 0);
      if (totalInput <= 0) {
        setError(tErrors("bid.placeFailed"));
        setIsLoading(false);
        return;
      }
    } else if (isNaN(amount) || amount < minBid) {
      setError(
        tErrors("validation.minBid", {
          symbol: item.currency.symbol,
          amount: minBid.toFixed(2),
        }),
      );
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch(
        `/api/auctions/${auction.id}/items/${item.id}/bids`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: isDenominationMode ? undefined : amount,
            enteredRepresentation,
            currencyProfileId: selectedCurrencyProfile?.id,
            isAnonymous:
              auction.bidderVisibility === "PER_BID"
                ? bidAsAnonymous
                : undefined,
          }),
        },
      );

      const result = await res.json();
      if (res.ok) await mutate();
      if (!isCurrentItem(requestItemId)) return;

      if (!res.ok) {
        const ruleViolations =
          result?.details?.type === "RULE_VIOLATION" &&
          Array.isArray(result?.details?.violations)
            ? (result.details.violations as Array<{ message?: string }>)
            : [];

        if (ruleViolations.length > 0) {
          setError(
            ruleViolations
              .map((violation) => violation.message)
              .filter((msg): msg is string => typeof msg === "string")
              .join(" • "),
          );
        } else {
          setError(result.message || tErrors("bid.placeFailed"));
        }
      } else {
        setBidAmount("");
        setDenominationBid({});
      }
    } catch {
      if (isCurrentItem(requestItemId)) setError(tErrors("generic"));
    } finally {
      if (isCurrentItem(requestItemId)) setIsLoading(false);
    }
  };

  const toggleSidebar = async () => {
    const newValue = !sidebarCollapsed;
    setSidebarCollapsed(newValue);
    // Persist to server
    try {
      await fetch("/api/user/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemSidebarCollapsed: newValue }),
      });
    } catch (err) {
      console.error("Failed to save sidebar preference:", err);
    }
  };

  const handleEndItem = async () => {
    const requestItemId = item.id;
    setIsEndingItem(true);
    try {
      const res = await fetch(`/api/auctions/${auction.id}/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endDate: new Date().toISOString() }),
      });

      if (!res.ok) {
        const data = await res.json();
        if (!isCurrentItem(requestItemId)) return;
        showToast(data.message || tEdit("endFailed"), "error");
      } else {
        await mutate();
        if (!isCurrentItem(requestItemId)) return;
        showToast(tEdit("endNowSuccess"), "success");
        setShowEndModal(false);
      }
    } catch {
      if (isCurrentItem(requestItemId)) showToast(tErrors("generic"), "error");
    } finally {
      if (isCurrentItem(requestItemId)) setIsEndingItem(false);
    }
  };

  if (accessLost) {
    return (
      <div className="min-h-screen bg-base-100 relative overflow-x-hidden">
        <div className="relative z-10 mb-5 sm:mb-0">
          <Navbar user={user} />
          <main className="bg-base-200/30 min-h-[calc(100vh-64px)]">
            <AuctionAccessLost auctionName={auction.name} />
          </main>
        </div>
        <MobileBottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-100 relative overflow-x-hidden selection:bg-primary/20">
      {/* Background decorations */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[128px] translate-x-1/3 -translate-y-1/3"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/5 rounded-full blur-[128px] -translate-x-1/3 translate-y-1/3"></div>
      </div>

      <div className="relative z-10 mb-5 sm:mb-0">
        <Navbar user={user} />

        <div className="flex h-[calc(100vh-64px)]">
          {/* Items Sidebar */}
          <ItemsSidebar
            items={sidebarItems}
            auctionId={auction.id}
            auctionEndDate={auction.endDate}
            currentItemId={initialItem.id}
            userId={user.id}
            collapsed={sidebarCollapsed}
            onToggle={toggleSidebar}
          />

          {/* Main Content Area */}
          <main className="christmas-item-page flex-1 overflow-y-auto bg-base-200/30">
            <div className="christmas-item-content container mx-auto px-4 py-8 pb-20 max-w-6xl">
              <div className="mb-6 flex items-center justify-between ">
                <Link
                  href={`/auctions/${auction.id}`}
                  className="btn btn-ghost btn-sm gap-2 hover:bg-base-content/5 w-full"
                >
                  <span className="icon-[tabler--arrow-left] size-4 text-wrap"></span>
                  {tAuction("invite.backTo", { name: auction.name })}
                </Link>
              </div>

              {/* Draft Banner - Only visible to item owner */}
              {!item.isPublished && isItemOwner && (
                <div className="alert alert-warning mb-6 shadow-lg border border-warning/30">
                  <span className="icon-[tabler--eye-off] size-6"></span>
                  <div className="flex-1">
                    <h3 className="font-bold">{tEdit("statusDraft")}</h3>
                    <p className="text-sm opacity-80">
                      {tEdit("draftDescription")}
                    </p>
                  </div>
                  <Link
                    href={`/auctions/${auction.id}/items/${item.id}/edit`}
                    className="btn btn-warning btn-sm gap-1"
                  >
                    <span className="icon-[tabler--eye] size-4"></span>
                    {tEdit("publish")}
                  </Link>
                </div>
              )}

              <div className="christmas-detail-columns flex flex-col xl:flex-row gap-8 items-start">
                {/* Main Content */}
                <div className="christmas-detail-main flex-1 w-full min-w-0">
                  <div className="christmas-detail-card card bg-base-100/80 backdrop-blur-sm border border-base-content/5 shadow-xl">
                    <ChristmasFlake />
                    <div className="card-body p-6 sm:p-8">
                      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4 mb-6">
                        <div className="w-full">
                          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">
                            {item.name}
                          </h1>
                          <div className="flex items-center gap-2 text-sm text-base-content/60 ">
                            <span className="icon-[tabler--user] size-4"></span>
                            <span>{t("listedBy")}</span>
                            <span className="font-medium text-base-content/80">
                              {item.creator.name || item.creator.email}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 self-start w-full sm:w-auto flex-col items-end">
                          {isItemOwner && (
                            <span className="badge badge-secondary font-bold gap-1 w-auto whitespace-nowrap sm:w-full">
                              <span className="icon-[tabler--tag] size-3"></span>
                              {t("yourListing")}
                            </span>
                          )}
                          {isEnded && (
                            <div className="badge badge-error gap-1 font-bold w-auto sm:w-full">
                              <span className="icon-[tabler--flag-filled] size-3"></span>
                              {tStatus("ended")}
                            </div>
                          )}
                          {canEdit && (
                            <Link
                              href={`/auctions/${auction.id}/items/${item.id}/edit`}
                              className="btn btn-outline btn-sm gap-2 w-full"
                            >
                              <span className="icon-[tabler--edit] size-4"></span>
                              {tCommon("edit")}
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Image Gallery */}
                      {images.length > 0 ? (
                        <div className="mb-8">
                          {/* Main Image with Navigation */}
                          <div className="relative aspect-video bg-base-200/50 rounded-2xl overflow-hidden mb-4 border border-base-content/5 shadow-inner group">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={images[selectedImageIndex]?.publicUrl}
                              alt={`${item.name} - ${t("gallery.imageOf", {
                                current: selectedImageIndex + 1,
                                total: images.length,
                              })}`}
                              className="w-full h-full object-contain"
                            />
                            {/* Navigation Buttons */}
                            {images.length > 1 && (
                              <>
                                <button
                                  onClick={() =>
                                    setSelectedImageIndex((prev) =>
                                      prev === 0 ? images.length - 1 : prev - 1,
                                    )
                                  }
                                  className="absolute left-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-base-100/80 backdrop-blur border-none hover:bg-base-100 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                  aria-label={t("gallery.previousImage")}
                                >
                                  <span className="icon-[tabler--chevron-left] size-5"></span>
                                </button>
                                <button
                                  onClick={() =>
                                    setSelectedImageIndex((prev) =>
                                      prev === images.length - 1 ? 0 : prev + 1,
                                    )
                                  }
                                  className="absolute right-4 top-1/2 -translate-y-1/2 btn btn-circle btn-sm bg-base-100/80 backdrop-blur border-none hover:bg-base-100 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                                  aria-label={t("gallery.nextImage")}
                                >
                                  <span className="icon-[tabler--chevron-right] size-5"></span>
                                </button>
                                {/* Image Counter */}
                                <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-full font-medium">
                                  {selectedImageIndex + 1} / {images.length}
                                </div>
                              </>
                            )}
                          </div>
                          {/* Thumbnails */}
                          {images.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-base-300 scrollbar-track-transparent">
                              {images.map((img, index) => (
                                <button
                                  key={img.id}
                                  onClick={() => setSelectedImageIndex(index)}
                                  className={`shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                                    index === selectedImageIndex
                                      ? "border-primary ring-2 ring-primary/20"
                                      : "border-transparent opacity-70 hover:opacity-100 hover:border-base-300"
                                  }`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={img.publicUrl}
                                    alt={t("gallery.thumbnail", {
                                      index: index + 1,
                                    })}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="mb-8 aspect-video bg-base-200/50 rounded-2xl flex items-center justify-center border border-base-content/5">
                          <div className="text-center text-base-content/30">
                            <span className="icon-[tabler--photo-off] size-16 mb-2"></span>
                            <p>{t("gallery.noImages")}</p>
                          </div>
                        </div>
                      )}

                      {item.description && (
                        <div className="mb-8">
                          <h2 className="font-bold text-lg mb-3 flex items-center gap-2">
                            <span className="icon-[tabler--file-description] size-5 text-primary"></span>
                            {t("create.description")}
                          </h2>
                          <div className="bg-base-200/30 p-4 rounded-xl border border-base-content/5">
                            <RichTextRenderer
                              content={item.description}
                              className="text-base-content/80"
                            />
                          </div>
                        </div>
                      )}

                      <div className="divider opacity-50"></div>

                      {/* Bid History */}
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <h2 className="font-bold text-lg flex items-center gap-2">
                            <span className="icon-[tabler--history] size-5 text-secondary"></span>
                            {t("history.title")}
                            <span className="badge badge-sm badge-ghost">
                              {bids.length}
                            </span>
                          </h2>
                        </div>

                        {bids.length === 0 ? (
                          <div className="text-center py-12 bg-base-200/30 rounded-xl border border-base-content/5 border-dashed">
                            <div className="bg-base-200 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                              <span className="icon-[tabler--gavel] size-6 text-base-content/30"></span>
                            </div>
                            <p className="text-base-content/60 font-medium">
                              {t("history.noBids")}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {bids.map((bid, index) => (
                              <div
                                key={bid.id}
                                className={`flex justify-between items-center p-4 rounded-xl border transition-all ${
                                  index === 0
                                    ? "bg-primary/5 border-primary/20 shadow-sm"
                                    : "bg-base-100 border-base-content/5 hover:bg-base-200/50"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                      index === 0
                                        ? "bg-primary text-primary-content"
                                        : "bg-base-300 text-base-content/60"
                                    }`}
                                  >
                                    {index === 0 ? (
                                      <span className="icon-[tabler--trophy] size-4"></span>
                                    ) : (
                                      <span className="icon-[tabler--user] size-4"></span>
                                    )}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`font-semibold ${
                                          index === 0 ? "text-primary" : ""
                                        }`}
                                      >
                                        {bid.user
                                          ? bid.user.name ||
                                            t("history.anonymous")
                                          : t("history.anonymous")}
                                      </span>
                                      {index === 0 && (
                                        <span className="badge badge-primary badge-xs">
                                          {t("history.highest")}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-xs text-base-content/50">
                                      {formatBidTime(bid.createdAt)}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold font-mono text-lg">
                                    {formatAuctionBidDisplay({
                                      amount: bid.amount,
                                      enteredRepresentation:
                                        bid.enteredRepresentation,
                                      profile: bid.currencyProfile,
                                      fallbackSymbol: item.currency.symbol,
                                    })}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="divider opacity-50"></div>

                      {/* Discussions Section */}
                      <DiscussionSection
                        key={initialItem.id}
                        auctionId={auction.id}
                        itemId={initialItem.id}
                        channelKey={realtimeAccess.channelKey}
                        currentUserId={user.id}
                        itemCreatorId={initialItem.creator.id}
                        isOwnerOrAdmin={isOwnerOrAdmin}
                        initialDiscussions={initialDiscussions}
                        discussionsEnabled={initialItem.discussionsEnabled}
                      />
                    </div>
                  </div>
                </div>

                {/* Sidebar - Bidding */}
                <div className="w-full xl:w-96 shrink-0">
                  <div className="card bg-base-100/80 backdrop-blur-sm border border-base-content/5 shadow-xl sticky top-4">
                    <div className="card-body p-6">
                      <h2 className="card-title flex items-center gap-2 mb-2">
                        <span className="icon-[tabler--gavel] size-6 text-primary"></span>
                        {t("bid.title")}
                      </h2>

                      <div className="bg-base-200/50 border border-base-content/5 rounded-xl p-5 my-4">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-base-content/60 uppercase tracking-wide">
                            {t("bid.currentBid")}
                          </span>
                          {!isEnded && (
                            <span className="badge badge-sm badge-success gap-1 animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
                              {tStatus("live")}
                            </span>
                          )}
                        </div>
                        <div className="text-4xl font-extrabold text-primary tracking-tight mb-2">
                          {item.currency.symbol}
                          {(item.currentBid || item.startingBid).toFixed(2)}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-base-content/50">
                          <span className="icon-[tabler--arrow-up] size-3"></span>
                          {t("bid.startingBid")}: {item.currency.symbol}
                          {item.startingBid.toFixed(2)}
                        </div>
                      </div>

                      {isHighestBidder && (
                        <div className="alert alert-success shadow-sm mb-4 border-none bg-success/10 text-success-content">
                          <span className="icon-[tabler--trophy] size-5 text-success"></span>
                          <span className="font-semibold text-success">
                            {t("bid.highestBidder")}
                          </span>
                        </div>
                      )}

                      {item.endDate && (
                        <div
                          className={`flex flex-col gap-2 text-sm mb-6 p-3 rounded-lg ${
                            isEnded
                              ? "bg-error/10 text-error"
                              : "bg-base-200/50 text-base-content/70"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`icon-[tabler--${
                                isEnded ? "flag-filled" : "clock"
                              }] size-5`}
                            ></span>
                            <span className="font-medium">
                              {isEnded
                                ? t("bid.biddingEnded")
                                : tTime("endsAt")}
                              :
                            </span>
                            <span className="font-mono">
                              {formatEndDate(item.endDate)}
                            </span>
                          </div>
                          {item.antiSnipeEnabled && !isEnded && (
                            <div className="flex items-center gap-1.5 text-xs text-warning">
                              <span className="icon-[tabler--shield] size-3.5"></span>
                              <span>
                                {item.antiSnipeThresholdSeconds >= 60 &&
                                item.antiSnipeExtensionSeconds >= 60
                                  ? t("bid.antiSnipeInfo", {
                                      minutes: Math.round(
                                        item.antiSnipeThresholdSeconds / 60,
                                      ),
                                      extension: Math.round(
                                        item.antiSnipeExtensionSeconds / 60,
                                      ),
                                    })
                                  : t("bid.antiSnipeInfoSeconds", {
                                      seconds: item.antiSnipeThresholdSeconds,
                                      extension: item.antiSnipeExtensionSeconds,
                                    })}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {error && (
                        <div className="alert alert-error mb-4 shadow-sm text-sm">
                          <span className="icon-[tabler--alert-circle] size-5"></span>
                          <span>{error}</span>
                        </div>
                      )}

                      {canBid && !isEnded ? (
                        <form onSubmit={handleBid} className="space-y-4">
                          <div className="form-control">
                            <label className="label">
                              <span className="label-text font-medium">
                                {t("bid.yourBid")}
                              </span>
                              <span className="label-text-alt text-base-content/60">
                                {t("bid.minBid")}: {item.currency.symbol}
                                {minBid.toFixed(2)}
                              </span>
                            </label>

                            {availableCurrencyProfiles.length > 0 && (
                              <select
                                className="select select-bordered w-full mb-3"
                                value={selectedCurrencyProfile?.id || ""}
                                onChange={(e) =>
                                  setSelectedCurrencyProfileId(e.target.value)
                                }
                              >
                                {availableCurrencyProfiles.map((profile) => (
                                  <option key={profile.id} value={profile.id}>
                                    {profile.name} ({profile.symbol})
                                  </option>
                                ))}
                              </select>
                            )}

                            {selectedCurrencyProfile?.inputMode ===
                              "DENOMINATION" &&
                            denominationComponents.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                {denominationComponents.map((component) => (
                                  <label
                                    key={component.key}
                                    className="form-control"
                                  >
                                    <span className="label-text text-xs mb-1">
                                      {component.label}
                                    </span>
                                    <input
                                      type="number"
                                      min={0}
                                      step={1}
                                      value={
                                        denominationBid[component.key] ?? ""
                                      }
                                      onChange={(e) =>
                                        setDenominationBid((prev) => ({
                                          ...prev,
                                          [component.key]: e.target.value,
                                        }))
                                      }
                                      className="input input-bordered input-sm w-full"
                                    />
                                  </label>
                                ))}
                              </div>
                            ) : (
                              <div className="join w-full shadow-sm">
                                <span className="join-item btn btn-active cursor-default bg-base-200 border-base-300">
                                  {selectedCurrencyProfile?.symbol ||
                                    item.currency.symbol}
                                </span>
                                <input
                                  type="number"
                                  value={bidAmount}
                                  onChange={(e) => setBidAmount(e.target.value)}
                                  placeholder={minBid.toFixed(2)}
                                  min={minBid}
                                  step={
                                    selectedCurrencyProfile?.fractionMode ===
                                    "INTEGER_ONLY"
                                      ? "1"
                                      : "0.01"
                                  }
                                  required
                                  className="join-item input input-bordered w-full focus:outline-none"
                                />
                              </div>
                            )}
                          </div>

                          {auction.bidderVisibility === "PER_BID" && (
                            <label className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-base-200/50 transition-colors">
                              <input
                                type="checkbox"
                                checked={bidAsAnonymous}
                                onChange={(e) =>
                                  setBidAsAnonymous(e.target.checked)
                                }
                                className="checkbox checkbox-sm checkbox-primary"
                              />
                              <div className="flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm font-medium">
                                    {t("bid.bidAsAnonymous")}
                                  </span>
                                  <div
                                    className="tooltip tooltip-top"
                                    data-tip={t("bid.anonymousTooltip")}
                                  >
                                    <span className="icon-[tabler--info-circle] size-3.5 text-base-content/40 cursor-help"></span>
                                  </div>
                                </div>
                              </div>
                            </label>
                          )}

                          <Button
                            type="submit"
                            variant="primary"
                            modifier="block"
                            isLoading={isLoading}
                            loadingText={t("bid.placingBid")}
                            className="btn-lg shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:-translate-y-0.5 transition-all"
                            icon={
                              <span className="icon-[tabler--gavel] size-5"></span>
                            }
                          >
                            {t("bid.placeBid")}
                          </Button>
                        </form>
                      ) : isEnded ? (
                        <div className="space-y-4">
                          <div className="text-center py-6 bg-base-200/30 rounded-xl border border-base-content/5">
                            <span className="icon-[tabler--hammer-off] size-8 text-base-content/20 mb-2"></span>
                            <div className="text-base-content/60 font-medium">
                              {t("bid.biddingEnded")}
                            </div>
                          </div>
                          {winnerEmail && (
                            <div className="alert alert-info shadow-sm">
                              <span className="icon-[tabler--trophy] size-5"></span>
                              <div>
                                <div className="font-bold">Winner Contact</div>
                                <a
                                  href={`mailto:${winnerEmail}`}
                                  className="text-sm text-info-content underline underline-offset-2 hover:opacity-80 transition-opacity"
                                >
                                  {winnerEmail}
                                </a>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : isItemOwner ? (
                        <div className="space-y-4">
                          <div className="alert alert-info shadow-sm">
                            <span className="icon-[tabler--info-circle] size-5"></span>
                            <span>{t("bid.cannotBidOwn")}</span>
                          </div>
                          {canEdit && !isEnded && (
                            <button
                              onClick={() => setShowEndModal(true)}
                              className="btn btn-error btn-block gap-2"
                            >
                              <span className="icon-[tabler--player-stop] size-5"></span>
                              {tEdit("endButton")}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-6 bg-base-200/30 rounded-xl border border-base-content/5 text-base-content/60">
                          You cannot bid on this item.
                        </div>
                      )}

                      <div className="divider opacity-50 my-6"></div>

                      <div className="text-sm space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-base-content/60 flex items-center gap-2">
                            <span className="icon-[tabler--currency-dollar] size-4"></span>
                            Currency
                          </span>
                          <span className="font-medium">
                            {item.currency.name}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-base-content/60 flex items-center gap-2">
                            <span className="icon-[tabler--chart-bar] size-4"></span>
                            Min Increment
                          </span>
                          <span className="font-medium">
                            {item.currency.symbol}
                            {item.minBidIncrement.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-base-content/60 flex items-center gap-2">
                            <span className="icon-[tabler--users] size-4"></span>
                            Total Bids
                          </span>
                          <span className="badge badge-ghost font-medium">
                            {bids.length}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="christmas-scene-slot">
                  <ChristmasScene placement="sidebar" />
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      <MobileBottomNav />

      {/* End Item Confirmation Modal */}
      {showEndModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <span className="icon-[tabler--alert-triangle] size-5 text-warning"></span>
              {tEdit("confirmEnd", { name: item.name })}
            </h3>
            <p className="py-4 text-base-content/70">
              {tEdit("endDescription")}
            </p>
            <p className="text-sm text-base-content/60">
              {bids.length > 0
                ? tEdit("endMessageWithBids")
                : tEdit("endMessageNoBids")}
            </p>
            <div className="modal-action">
              <button
                className="btn btn-ghost"
                onClick={() => setShowEndModal(false)}
                disabled={isEndingItem}
              >
                {tCommon("cancel")}
              </button>
              <Button
                onClick={handleEndItem}
                variant="error"
                isLoading={isEndingItem}
                loadingText={tCommon("loading")}
              >
                <span className="icon-[tabler--player-stop] size-4"></span>
                {tEdit("endButton")}
              </Button>
            </div>
          </div>
          <div
            className="modal-backdrop bg-black/50"
            onClick={() => !isEndingItem && setShowEndModal(false)}
          ></div>
        </div>
      )}
    </div>
  );
}

export const getServerSideProps = withAuth(async (context) => {
  const auctionId = context.params?.id as string;
  const itemId = context.params?.itemId as string;

  // Check membership with auction info
  const membership = await auctionService.getUserMembershipWithAuction(
    auctionId,
    context.session.user.id,
  );

  if (!membership) {
    return {
      redirect: {
        destination: "/dashboard",
        permanent: false,
      },
    };
  }

  // Get item detail for page
  const itemData = await itemService.getItemDetailPageData(
    itemId,
    auctionId,
    context.session.user.id,
    membership.auction.bidderVisibility,
    auctionService.isAdmin(membership),
    membership.auction.endDate,
  );

  if (!itemData) {
    return {
      redirect: {
        destination: `/auctions/${auctionId}`,
        permanent: false,
      },
    };
  }

  // Get sidebar items
  const auctionItems = await itemService.getAuctionItemsForListPage(
    auctionId,
    context.session.user.id,
  );

  // Get user settings
  const userSettings = await userService.getUserSettings(
    context.session.user.id,
  );

  return {
    props: {
      user: {
        id: context.session.user.id,
        name: context.session.user.name || null,
        email: context.session.user.email || "",
      },
      auction: {
        id: membership.auction.id,
        name: membership.auction.name,
        bidderVisibility: membership.auction.bidderVisibility,
        endDate: membership.auction.endDate?.toISOString() ?? null,
        channelKey: membership.auction.channelKey,
      },
      auctionItems,
      itemSidebarCollapsed: userSettings?.itemSidebarCollapsed ?? false,
      item: itemData.item,
      bids: itemData.bids,
      discussions: itemData.discussions,
      isHighestBidder: itemData.isHighestBidder,
      canBid: itemData.canBid,
      canEdit: itemData.canEdit,
      isItemOwner: itemData.isItemOwner,
      isOwnerOrAdmin: auctionService.isAdmin(membership),
      winnerEmail: itemData.winnerEmail,
      images: itemData.images,
      messages: await getMessages(context.locale as Locale),
    },
  };
});
