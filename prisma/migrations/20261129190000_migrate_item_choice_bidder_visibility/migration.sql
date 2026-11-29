-- Auctions created before 20251212135526_add_notifications got the init
-- migration's 'ITEM_CHOICE' default for "bidderVisibility". The Prisma enum
-- BidderVisibility no longer lists that value, so every Prisma read of such
-- an auction fails (P2023) and its pages, lists, bids and results return
-- errors. The app already hid bidders in these auctions, so they become
-- ANONYMOUS, the mode that keeps bidder identities hidden from members.
--
-- Data only and safe to run again: only rows that still hold 'ITEM_CHOICE'
-- change. "updatedAt" is left alone because no owner edited these auctions.
UPDATE "auctions"
SET "bidderVisibility" = 'ANONYMOUS'
WHERE "bidderVisibility" = 'ITEM_CHOICE';
