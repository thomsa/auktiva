import type { KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { joinClasses } from "@/components/paper/join-classes";
import { useImageGallery } from "@/hooks/ui";

interface ItemImage {
  id: string;
  publicUrl: string;
}

interface ItemGalleryProps {
  images: readonly ItemImage[];
  itemName: string;
  className?: string;
}

const STEP_KEYS: Record<string, "previous" | "next"> = {
  ArrowLeft: "previous",
  ArrowRight: "next",
};

export function ItemGallery({ images, itemName, className }: ItemGalleryProps) {
  const t = useTranslations("item.gallery");
  const total = images.length;
  const { selectedIndex, setSelectedIndex, next, previous } =
    useImageGallery(total);
  const shownIndex = Math.min(selectedIndex, Math.max(total - 1, 0));
  const shown = images[shownIndex];
  const hasSteps = total > 1;

  const stepWithArrows = (event: KeyboardEvent<HTMLElement>) => {
    const step = STEP_KEYS[event.key];
    if (!hasSteps || !step) return;
    event.preventDefault();
    if (step === "next") next();
    else previous();
  };

  if (!shown) {
    return (
      <div
        className={joinClasses(
          "item-gallery",
          "item-gallery--empty",
          className,
        )}
      >
        <div className="item-gallery-stage">
          <span
            aria-hidden="true"
            className="icon-[tabler--photo-off] size-12"
          ></span>
          <p>{t("noImages")}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={joinClasses("item-gallery", className)}
      onKeyDown={stepWithArrows}
    >
      <div className="item-gallery-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shown.publicUrl}
          alt={t("imageAlt", {
            title: itemName,
            current: shownIndex + 1,
            total,
          })}
          className="item-gallery-image"
        />
        {hasSteps && (
          <>
            <button
              type="button"
              onClick={previous}
              className="item-gallery-step item-gallery-step--previous"
              aria-label={t("previousImage")}
            >
              <span
                aria-hidden="true"
                className="icon-[tabler--chevron-left] size-5"
              ></span>
            </button>
            <button
              type="button"
              onClick={next}
              className="item-gallery-step item-gallery-step--next"
              aria-label={t("nextImage")}
            >
              <span
                aria-hidden="true"
                className="icon-[tabler--chevron-right] size-5"
              ></span>
            </button>
            <p className="item-gallery-counter" aria-live="polite">
              {t("counter", { current: shownIndex + 1, total })}
            </p>
          </>
        )}
      </div>
      {hasSteps && (
        <div className="item-gallery-thumbs">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className="item-gallery-thumb"
              aria-current={index === shownIndex ? "true" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.publicUrl}
                alt={t("thumbnail", { index: index + 1 })}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
