import { ArrowUpRight, X, Sparkles, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";

export function NorthstarMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M20 2L24.8 15.2L38 20L24.8 24.8L20 38L15.2 24.8L2 20L15.2 15.2L20 2Z"
        fill="currentColor"
      />
      <path
        d="M20 12L22.1 17.9L28 20L22.1 22.1L20 28L17.9 22.1L12 20L17.9 17.9L20 12Z"
        fill="white"
        fillOpacity=".85"
      />
    </svg>
  );
}
export function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled = false,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "light";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`ns-button ${variant} ${className}`}
    >
      {children}
    </button>
  );
}
export function SectionTitle({
  title,
  eyebrow,
  action,
  onAction,
}: {
  title: string;
  eyebrow?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
      </div>
      {action && (
        <button onClick={onAction} className="text-link">
          {action}
          <ArrowUpRight size={15} />
        </button>
      )}
    </div>
  );
}
export function Modal({
  title,
  eyebrow,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    function key(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const items = ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input, textarea, select, a[href], [tabindex="0"]'
        );
        if (!items?.length) return;
        const first = items[0],
          last = items[items.length - 1];
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="modal-overlay"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`modal ${wide ? "wide" : ""}`}
      >
        <button
          className="modal-close icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        {eyebrow && <p className="eyebrow green">{eyebrow}</p>}
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}
export function Loading({
  text = "Finding your next step…",
}: {
  text?: string;
}) {
  return (
    <div className="loading-state">
      <Loader2 size={24} className="spin" />
      <p>{text}</p>
    </div>
  );
}
export function AiLabel({ light = false }: { light?: boolean }) {
  return (
    <span className={`ai-label ${light ? "on-dark" : ""}`}>
      <Sparkles size={12} /> PERSONAL GUIDANCE
    </span>
  );
}
