import type { ReactNode } from "react";
import {
  LayoutGroup,
  MotionConfig,
  motion,
  type Transition,
} from "framer-motion";
import { JoinTicket } from "./JoinTicket";
import { TvTicket } from "./TvTicket";
import type { TvGridProps } from "./tv-types";

const LIFTED_SPRING: Transition = {
  type: "spring",
  stiffness: 170,
  damping: 22,
};

const SETTLING_SPRING: Transition = {
  type: "spring",
  stiffness: 230,
  damping: 28,
};

const LIFTED_SCALE = [1.04, 1];
const LIFTED_Z_INDEX = 5;
const RESTING_Z_INDEX = 1;
const JOIN_SLOT_ID = "tv-join";

function slotTitleId(slotId: string) {
  return `${slotId}-title`;
}

function TvSlot({
  lifted,
  titleId,
  children,
}: {
  lifted: boolean;
  titleId: string;
  children: ReactNode;
}) {
  const spring = lifted ? LIFTED_SPRING : SETTLING_SPRING;

  return (
    <motion.article
      layout
      className="tv-slot"
      aria-labelledby={titleId}
      style={{ zIndex: lifted ? LIFTED_Z_INDEX : RESTING_Z_INDEX }}
      animate={{ scale: lifted ? LIFTED_SCALE : 1 }}
      transition={{ layout: spring, scale: spring }}
    >
      {children}
    </motion.article>
  );
}

export function TvGrid({
  lots,
  newBidItemId,
  resolveCurrencyProfile,
}: TvGridProps) {
  const joinTitleId = slotTitleId(JOIN_SLOT_ID);

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div className="tv-grid">
          {lots.map((item) => {
            const isNewBid = item.id === newBidItemId;
            const titleId = slotTitleId(`tv-lot-${item.id}`);
            return (
              <TvSlot key={item.id} lifted={isNewBid} titleId={titleId}>
                <TvTicket
                  item={item}
                  titleId={titleId}
                  isNewBid={isNewBid}
                  resolveCurrencyProfile={resolveCurrencyProfile}
                />
              </TvSlot>
            );
          })}
          <TvSlot key={JOIN_SLOT_ID} lifted={false} titleId={joinTitleId}>
            <JoinTicket titleId={joinTitleId} />
          </TvSlot>
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
