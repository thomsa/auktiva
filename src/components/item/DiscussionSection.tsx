import { useTranslations } from "next-intl";
import { useState, useCallback, useEffect, useRef } from "react";
import { DiscussionForm } from "./DiscussionForm";
import { DiscussionItem } from "./DiscussionItem";
import {
  Events,
  useEvent,
  useItemChannel,
  useOnChannelChange,
  useOnRealtimeReconnect,
} from "@/hooks/realtime";
import type {
  DiscussionNewEvent,
  DiscussionDeletedEvent,
} from "@/lib/realtime/events";

export interface Discussion {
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

interface DiscussionSectionProps {
  auctionId: string;
  itemId: string;
  /** Current channel key of the item's auction; null stops realtime. */
  channelKey: string | null;
  currentUserId: string;
  itemCreatorId: string;
  isOwnerOrAdmin: boolean;
  initialDiscussions: Discussion[];
  discussionsEnabled: boolean;
}

type SortOrder = "newest" | "oldest";
type DiscussionUpdate = (items: Discussion[], order: SortOrder) => Discussion[];

interface DiscussionRequest {
  controller: AbortController;
  updates: DiscussionUpdate[];
}

export function DiscussionSection({
  auctionId,
  itemId,
  channelKey,
  currentUserId,
  itemCreatorId,
  isOwnerOrAdmin,
  initialDiscussions,
  discussionsEnabled,
}: DiscussionSectionProps) {
  const t = useTranslations("discussions");
  const tErrors = useTranslations("errors");

  const [discussions, setDiscussions] =
    useState<Discussion[]>(initialDiscussions);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const discussionsRequest = useRef<DiscussionRequest | null>(null);

  // Subscribe to item channel for realtime discussion updates
  const itemChannel = useItemChannel(itemId, channelKey);

  // Reset state when item changes
  useEffect(() => {
    setDiscussions(initialDiscussions);
    setSortOrder("newest");
    setReplyingTo(null);
    setEditingId(null);
    setError(null);
    return () => {
      discussionsRequest.current?.controller.abort();
      discussionsRequest.current = null;
    };
  }, [itemId, initialDiscussions]);

  const applyDiscussionUpdate = useCallback(
    (update: DiscussionUpdate) => {
      discussionsRequest.current?.updates.push(update);
      setDiscussions((items) => update(items, sortOrder));
    },
    [sortOrder],
  );

  // Handle realtime new discussion events - optimistically add to list
  const handleNewDiscussion = useCallback(
    (event: DiscussionNewEvent) => {
      // Don't add if it's from the current user (already added optimistically)
      if (event.authorId === currentUserId) return;

      const newDiscussion: Discussion = {
        id: event.discussionId,
        content: event.content,
        createdAt: event.createdAt,
        updatedAt: event.createdAt,
        isEdited: false,
        parentId: event.parentId,
        user: {
          id: event.authorId,
          name: event.authorName,
          image: null,
        },
        replies: [],
      };

      applyDiscussionUpdate((current, order) => {
        // Helper to check if discussion exists anywhere in the tree
        const existsInTree = (items: Discussion[], id: string): boolean => {
          for (const item of items) {
            if (item.id === id) return true;
            if (existsInTree(item.replies, id)) return true;
          }
          return false;
        };

        // Check if already exists (dedup)
        if (existsInTree(current, event.discussionId)) return current;

        // If it's a reply, add it under the parent
        if (event.parentId) {
          const addReplyToParent = (items: Discussion[]): Discussion[] => {
            return items.map((item) => {
              if (item.id === event.parentId) {
                // Found the parent - add reply
                return {
                  ...item,
                  replies: [...item.replies, newDiscussion],
                };
              }
              // Recursively check nested replies
              return {
                ...item,
                replies: addReplyToParent(item.replies),
              };
            });
          };
          return addReplyToParent(current);
        }

        // Top-level discussion - add based on sort order
        if (order === "newest") {
          return [newDiscussion, ...current];
        } else {
          return [...current, newDiscussion];
        }
      });
    },
    [applyDiscussionUpdate, currentUserId],
  );

  // Handle realtime discussion deleted events - remove from list
  const handleDiscussionDeleted = useCallback(
    (event: DiscussionDeletedEvent) => {
      // Helper to recursively remove discussion from tree
      const removeDiscussion = (items: Discussion[]): Discussion[] => {
        return items
          .filter((d) => d.id !== event.discussionId)
          .map((d) => ({
            ...d,
            replies: removeDiscussion(d.replies),
          }));
      };

      applyDiscussionUpdate(removeDiscussion);
    },
    [applyDiscussionUpdate],
  );

  // Subscribe to realtime events
  useEvent(itemChannel, Events.DISCUSSION_NEW, handleNewDiscussion);
  useEvent(itemChannel, Events.DISCUSSION_DELETED, handleDiscussionDeleted);

  // Count total discussions including replies
  const countDiscussions = (items: Discussion[]): number => {
    return items.reduce(
      (count, item) => count + 1 + countDiscussions(item.replies),
      0,
    );
  };
  const totalCount = countDiscussions(discussions);

  const fetchDiscussions = useCallback(
    async (order: SortOrder) => {
      discussionsRequest.current?.controller.abort();
      const request: DiscussionRequest = {
        controller: new AbortController(),
        updates: [],
      };
      discussionsRequest.current = request;
      const { signal } = request.controller;
      try {
        const res = await fetch(
          `/api/auctions/${auctionId}/items/${itemId}/discussions?order=${order}`,
          { signal },
        );
        if (!res.ok) throw new Error(tErrors("generic"));
        const data: { discussions: Discussion[] } = await res.json();
        if (!signal.aborted) {
          // The snapshot can predate events delivered after the channel reconnects.
          const latest = request.updates.reduce(
            (items, update) => update(items, order),
            data.discussions,
          );
          setDiscussions(latest);
        }
      } catch {
        if (!signal.aborted) setError(tErrors("generic"));
      } finally {
        if (discussionsRequest.current === request) {
          discussionsRequest.current = null;
        }
      }
    },
    [auctionId, itemId, tErrors],
  );
  useOnRealtimeReconnect(itemChannel, () => fetchDiscussions(sortOrder));
  // After a channel key rotation, catch up once on the new channel.
  useOnChannelChange(itemChannel, () => fetchDiscussions(sortOrder));

  const handleSortChange = async (order: SortOrder) => {
    setSortOrder(order);
    await fetchDiscussions(order);
  };

  const handleSubmit = async (content: string, parentId?: string | null) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/auctions/${auctionId}/items/${itemId}/discussions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, parentId: parentId || null }),
        },
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || tErrors("discussion.createFailed"));
      }

      // Refresh to get proper tree structure
      await fetchDiscussions(sortOrder);
      setReplyingTo(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : tErrors("discussion.createFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (discussionId: string) => {
    setDeletingId(discussionId);
    setError(null);

    try {
      const res = await fetch(
        `/api/auctions/${auctionId}/items/${itemId}/discussions/${discussionId}`,
        {
          method: "DELETE",
        },
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || tErrors("discussion.deleteFailed"));
      }

      // Refresh to get proper tree structure after deletion
      await fetchDiscussions(sortOrder);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : tErrors("discussion.deleteFailed"),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleEdit = async (discussionId: string, content: string) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/auctions/${auctionId}/items/${itemId}/discussions/${discussionId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content }),
        },
      );

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || tErrors("discussion.updateFailed"));
      }

      // Refresh to get updated content
      await fetchDiscussions(sortOrder);
      setEditingId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : tErrors("discussion.updateFailed"),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h2 className="font-semibold flex items-center gap-2">
          <span className="icon-[tabler--messages] size-5"></span>
          {t("title")} ({totalCount})
        </h2>

        {discussions.length > 1 && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-base-content/70 whitespace-nowrap">
              {t("orderBy")}:
            </span>
            <select
              value={sortOrder}
              onChange={(e) => handleSortChange(e.target.value as SortOrder)}
              className="select select-sm select-bordered"
            >
              <option value="newest">{t("newest")}</option>
              <option value="oldest">{t("oldest")}</option>
            </select>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-error">
          <span className="icon-[tabler--alert-circle] size-5"></span>
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="btn btn-ghost btn-sm btn-circle"
          >
            <span className="icon-[tabler--x] size-4"></span>
          </button>
        </div>
      )}

      {/* New Discussion Form */}
      {discussionsEnabled ? (
        <DiscussionForm
          onSubmit={(content) => handleSubmit(content)}
          isSubmitting={isSubmitting && !replyingTo}
        />
      ) : (
        <div className="alert alert-info">
          <span className="icon-[tabler--message-off] size-5"></span>
          <span>{t("disabled")}</span>
        </div>
      )}

      {/* Discussions List */}
      {discussions.length === 0 ? (
        <p className="text-base-content/60 text-center py-8">{t("empty")}</p>
      ) : (
        <div className="space-y-4">
          {discussions.map((discussion) => (
            <DiscussionItem
              key={discussion.id}
              discussion={discussion}
              currentUserId={currentUserId}
              itemCreatorId={itemCreatorId}
              isOwnerOrAdmin={isOwnerOrAdmin}
              discussionsEnabled={discussionsEnabled}
              onDelete={handleDelete}
              onReply={handleSubmit}
              onEdit={handleEdit}
              isDeleting={deletingId === discussion.id}
              editingId={editingId}
              setEditingId={setEditingId}
              replyingTo={replyingTo}
              setReplyingTo={setReplyingTo}
              isSubmitting={isSubmitting}
              depth={0}
            />
          ))}
        </div>
      )}
    </div>
  );
}
