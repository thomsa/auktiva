import { ReactNode } from "react";

interface AlertMessageProps {
  type: "error" | "success" | "warning" | "info";
  children: ReactNode;
  className?: string;
}

// The washes and text colours come from theme.css (soft alerts); this adds
// the icon, the top-aligned layout and the live-region role.
const alertConfig = {
  error: { class: "alert-error", icon: "icon-[tabler--alert-circle]" },
  success: { class: "alert-success", icon: "icon-[tabler--circle-check]" },
  warning: { class: "alert-warning", icon: "icon-[tabler--alert-triangle]" },
  info: { class: "alert-info", icon: "icon-[tabler--info-circle]" },
};

export function AlertMessage({
  type,
  children,
  className = "",
}: AlertMessageProps) {
  const config = alertConfig[type];

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`alert ${config.class} items-start py-3 text-sm leading-normal ${className}`}
    >
      <span
        aria-hidden="true"
        className={`${config.icon} size-[19px] shrink-0 mt-px`}
      ></span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}
