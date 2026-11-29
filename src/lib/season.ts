/**
 * Season resolution for the Christmas layer.
 *
 * The layer is active from 20 November to 6 January inclusive, by the
 * visitor's local date. A browser-local override in
 * `localStorage["auktiva-season"]` forces it on (`"on"`) or off (`"off"`);
 * any other value, or no value, leaves the date to decide. The override has
 * no UI: it is a QA and support hook (see DESIGN.md, Seasonal layer).
 *
 * `_document.tsx` runs `seasonScript` inline before first paint, so the
 * `data-season` attribute, the seasonal colours and the garland padding are
 * in place on the first frame. Client components read the attribute with
 * `useSeason()` from `@/components/seasonal`.
 */

export type Season = "christmas";

/** The localStorage key of the season override. */
export const SEASON_OVERRIDE_KEY = "auktiva-season";

/**
 * Returns the active season for a local date and an override value.
 *
 * This function is also serialised into the inline script with
 * `Function.prototype.toString`, so it must stay self-contained: no imports,
 * no references to module scope and only syntax every supported browser
 * runs.
 */
export function resolveSeason(
  date: Date,
  override: string | null | undefined,
): Season | null {
  if (override === "on") return "christmas";
  if (override === "off") return null;

  const month = date.getMonth() + 1;
  const day = date.getDate();
  if ((month === 11 && day >= 20) || month === 12 || (month === 1 && day <= 6))
    return "christmas";
  return null;
}

/**
 * The inline statement `_document.tsx` runs before first paint. It reads the
 * override, resolves the season for today and sets `data-season` on the
 * root element. It never throws, so the theme logic after it always runs.
 */
export const seasonScript = `
  try {
    var seasonOverride = null;
    try {
      seasonOverride = window.localStorage.getItem(${JSON.stringify(SEASON_OVERRIDE_KEY)});
    } catch (e) {}
    var season = (${resolveSeason.toString()})(new Date(), seasonOverride);
    if (season) {
      document.documentElement.setAttribute('data-season', season);
    }
  } catch (e) {}
`;
