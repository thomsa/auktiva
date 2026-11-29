import { ReactNode } from "react";

interface EmptyStateProps {
  icon: string;
  title: string;
  description?: string;
  action?: ReactNode;
}

/**
 * A blank sheet: a quiet desk tile with the icon in ink-3, a sheet title and
 * one line of secondary text. Calm, because an empty list is not an error.
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center px-4 py-12 text-center">
      <span
        aria-hidden="true"
        className="grid size-14 place-items-center rounded-box border border-hair bg-base-200 text-ink-3"
      >
        <span className={`${icon} size-7`}></span>
      </span>
      <h2 className="mt-4 text-[17px] font-extrabold leading-[1.22] tracking-[-0.01em] text-base-content text-balance">
        {title}
      </h2>
      {description && (
        <p className="mt-2 max-w-md text-[15px] leading-normal text-ink-2 text-pretty">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
