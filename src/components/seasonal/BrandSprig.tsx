import { HollyArt } from "./HeaderHolly";
import { useSeason } from "./useSeason";

/**
 * A holly sprig on the brand mark. Mount it inside the navbar's `relative`
 * 36 by 34px brand-mark box; it sits against the top right of the ring.
 */
export function BrandSprig() {
  const season = useSeason();
  if (!season) return null;

  return <HollyArt className="season-sprig" />;
}
