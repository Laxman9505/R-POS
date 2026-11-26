import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ButtonIcon, type ButtonIconName } from "../icons/ButtonIcons";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  full?: boolean;
  loading?: boolean;
  icon?: ButtonIconName;
  children: ReactNode;
};

export function Button({ variant = "secondary", full = false, loading = false, icon, type = "button", className, children, disabled, ...rest }: ButtonProps) {
  const classes = ["btn", `btn-${variant}`, full ? "btn-full" : "", className].filter(Boolean).join(" ");

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="btn-spinner" aria-hidden="true" /> : icon ? <ButtonIcon name={icon} /> : null}
      {children}
    </button>
  );
}
