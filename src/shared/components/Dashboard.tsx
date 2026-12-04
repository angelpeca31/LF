import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";
export function PageHeading({
  title,
  subtitle,
  icon,
  badge = "Vista de demostración",
}: {
  title: string;
  subtitle: string;
  icon: IconName;
  badge?: string;
}) {
  return (
    <header className="page-heading">
      <div className="page-title-icon">
        <Icon name={icon} size={30} />
      </div>
      <div>
        <h1 id="module-title">{title}</h1>
        <p>{subtitle}</p>
      </div>
      <span className="demo-pill">{badge}</span>
    </header>
  );
}
export function Panel({
  title,
  icon,
  children,
  className = "",
  action,
}: {
  title: string;
  icon: IconName;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <section className={`card dashboard-panel ${className}`}>
      <div className="panel-heading">
        <Icon name={icon} />
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Progress({
  value,
  max,
  label,
}: {
  value: number;
  max: number;
  label: string;
}) {
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        style={{
          width: `${Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0))}%`,
        }}
      />
    </div>
  );
}
export function Ring({
  value,
  max,
  label,
  detail,
}: {
  value: number;
  max: number;
  label: string;
  detail: string;
}) {
  return (
    <div className="ring">
      <svg viewBox="0 0 160 160" aria-hidden="true">
        <circle cx="80" cy="80" r="67" className="ring-track" />
        <circle
          cx="80"
          cy="80"
          r="67"
          className="ring-value"
          strokeDasharray={`${Math.min(value / max, 1) * 421} 421`}
        />
      </svg>
      <div>
        <strong>{label}</strong>
        <span>{detail}</span>
      </div>
    </div>
  );
}
export function Action({
  icon,
  children,
  onClick,
}: {
  icon: IconName;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="quick-action" onClick={onClick}>
      <Icon name={icon} size={29} />
      <span>{children}</span>
    </button>
  );
}
export function Dialog({
  title,
  children,
  onClose,
  note = "Solo demostración. Los cambios se conservan durante esta sesión; no introduzcas datos personales.",
  className = "",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  note?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon-button"
          onClick={onClose}
          aria-label="Cerrar ventana"
        >
          ×
        </button>
      </div>
      <p className="dialog-note">{note}</p>
      {children}
    </dialog>
  );
}
export function FoodArt({ type = 1 }: { type?: number }) {
  return (
    <svg
      role="img"
      aria-label={
        ["Avena con fruta", "Bowl de pollo y vegetales", "Tostadas con huevo"][
          type
        ]
      }
      viewBox="0 0 180 130"
      className="food-art"
    >
      <ellipse cx="90" cy="110" rx="65" ry="8" fill="#24214012" />
      <path d="M20 62q5 54 70 54t70-54" fill="#E5E2EC" />
      <ellipse
        cx="90"
        cy="62"
        rx="70"
        ry="40"
        fill="#fff"
        stroke="#DAD6E4"
        strokeWidth="3"
      />
      <ellipse
        cx="90"
        cy="62"
        rx="60"
        ry="32"
        fill={type === 0 ? "#ECCD9D" : "#CBDFAB"}
      />
      {type === 0 ? (
        <g>
          <g fill="#6862AA">
            <circle cx="65" cy="48" r="7" />
            <circle cx="79" cy="42" r="6" />
            <circle cx="57" cy="63" r="6" />
          </g>
          <g fill="#EC8295">
            <path d="m98 40 17 3-9 16Z" />
            <path d="m116 56 17 4-13 13Z" />
          </g>
          <g fill="#F7EACB">
            <circle cx="86" cy="75" r="10" />
            <circle cx="104" cy="79" r="10" />
          </g>
        </g>
      ) : (
        <>
          <g fill="#6EA76E">
            <ellipse
              cx="57"
              cy="49"
              rx="15"
              ry="24"
              transform="rotate(-35 57 49)"
            />
            <ellipse
              cx="78"
              cy="43"
              rx="12"
              ry="22"
              transform="rotate(20 78 43)"
            />
          </g>
          <path
            d="M73 60q25-36 61-4l-28 32Z"
            fill={type === 1 ? "#EAA267" : "#C98E51"}
            stroke="#C88348"
            strokeWidth="3"
          />
          {type === 1 ? (
            <g stroke="#A96437" strokeWidth="4">
              <path d="m93 53 20 17m-30-8 20 17m1-32 19 16" />
            </g>
          ) : (
            <>
              <ellipse cx="100" cy="66" rx="22" ry="17" fill="#FFFBE9" />
              <circle cx="102" cy="65" r="9" fill="#F6BD46" />
            </>
          )}
          <circle cx="56" cy="77" r="14" fill="#F18B72" />
          <path d="M128 76q-8-19-21-2l-2 13q22 11 23-11" fill="#A2C866" />
          <path d="M119 76q-3-7-6 0v8h7Z" fill="#E1E997" />
        </>
      )}
    </svg>
  );
}
