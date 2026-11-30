export interface LandingPhoto {
  id: string;
  src: string;
  width: number;
  height: number;
  author: string;
  title: string;
  licence: string;
  licenceUrl: string;
  sourceUrl: string;
}

export type LandingPhotoKey =
  | "quilt"
  | "honey"
  | "balanceBike"
  | "lace"
  | "lens";

export const LANDING_PHOTOS: Record<LandingPhotoKey, LandingPhoto> = {
  quilt: {
    id: "f32537019",
    src: "/pictures/landing/photo-f32537019-960.webp",
    width: 960,
    height: 540,
    author: "Francis.arquesa",
    title: "Quilt 2",
    licence: "CC BY-SA 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Quilt_2.jpg",
  },
  honey: {
    id: "f123863416",
    src: "/pictures/landing/photo-f123863416-960.webp",
    width: 960,
    height: 640,
    author: "Cindy Shebley",
    title: "Jars of Honey on Display at the Fair (42128624510)",
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Jars_of_Honey_on_Display_at_the_Fair_(42128624510).jpg",
  },
  balanceBike: {
    id: "f50036741",
    src: "/pictures/landing/photo-f50036741-960.webp",
    width: 960,
    height: 640,
    author: "Zigmars l",
    title: "Wooden Balance Bike for Kids oak frame with flame red tires",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Wooden_Balance_Bike_for_Kids_oak_frame_with_flame_red_tires.jpg",
  },
  lace: {
    id: "f88940613",
    src: "/pictures/landing/photo-f88940613-960.webp",
    width: 960,
    height: 720,
    author: "Lisa Risager",
    title: "Open Source Scarf knit lace",
    licence: "CC BY-SA 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Open_Source_Scarf_knit_lace.jpg",
  },
  lens: {
    id: "f85764672",
    src: "/pictures/landing/photo-f85764672-960.webp",
    width: 960,
    height: 1061,
    author: "Dmitry Makeev",
    title: "Camera lens Helios 44 M",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Camera_lens_Helios_44_M.jpg",
  },
};

export const LANDING_PHOTO_LIST: LandingPhoto[] = Object.values(LANDING_PHOTOS);
