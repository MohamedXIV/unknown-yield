import { useRef, useState, type ReactNode } from "react";

/**
 * Four-layer physical hardware construction for panels, menus, and expanded sheets:
 * 1. Outer formed steel plate with 6 slotted screws & engraved top clamp
 * 2. Recessed brass bezel bed (.uy-inset-rim -> .uy-inset-rim-inner)
 * 3. Contained instrument (#122128) or archival paper (#dfd0b5) surface
 * 4. Interactive Layer 4 content (+ sticky reading magnification rail when aside)
 */
export type IndustrialPanelKind =
  | "inspect"
  | "terminal"
  | "notebook"
  | "menu"
  | "configuration"
  | "expedition";

const DEFAULT_CLAMP_LABELS: Record<IndustrialPanelKind, string> = {
  inspect: "INSPECT · FIELD SHEET",
  terminal: "TERMINAL UPLINK · 01",
  notebook: "NOTEBOOK · EMPIRICAL LOG",
  menu: "DIRECTIVE SEAL · 04",
  configuration: "CONFIG · SITE PREFERENCES",
  expedition: "EXPEDITION ARCHIVE · 01",
};

type Props = {
  as?: "aside" | "section";
  kind: IndustrialPanelKind;
  className?: string;
  ariaLabel?: string;
  dataPanelKind?: string;
  title?: string;
  subtitle?: string;
  titleId?: string;
  clampLabel?: string;
  headerEyebrow?: string;
  headerIcon?: ReactNode;
  header?: ReactNode;
  paper?: boolean;
  headerVariant?: "instrument" | "crimson";
  paperHeaderLabel?: string;
  hideReadingTools?: boolean;
  onClose?: () => void;
  bodyClassName?: string;
  children: ReactNode;
};

export default function IndustrialPanelFrame({
  as = "section",
  kind,
  className = "",
  ariaLabel,
  dataPanelKind,
  title,
  subtitle,
  titleId,
  clampLabel,
  headerEyebrow,
  headerIcon,
  header,
  paper,
  headerVariant,
  paperHeaderLabel,
  hideReadingTools = false,
  onClose,
  bodyClassName = "",
  children,
}: Props) {
  const isPaper = paper ?? (kind === "terminal" || kind === "notebook");
  const isCrimson = headerVariant
    ? headerVariant === "crimson"
    : isPaper || kind === "menu" || kind === "expedition";
  const [magnification, setMagnification] = useState(1);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const showReadingTools = as === "aside" && !hideReadingTools;
  const resolvedClamp = clampLabel ?? DEFAULT_CLAMP_LABELS[kind];

  const chrome = (
    <>
      <div className="uy-clipboard-clamp" aria-hidden="true">
        <span className="uy-pin" />
        <span className="uy-clamp-engraved">{resolvedClamp}</span>
        <span className="uy-pin" />
      </div>
      <div className="uy-outer-shell">
        <div className="uy-panel-bolts" aria-hidden="true">
          <span className="uy-bolt uy-bolt-tl" />
          <span className="uy-bolt uy-bolt-tr" />
          <span className="uy-bolt uy-bolt-ml" />
          <span className="uy-bolt uy-bolt-mr" />
          <span className="uy-bolt uy-bolt-bl" />
          <span className="uy-bolt uy-bolt-br" />
        </div>
        {/* Test hook anchor retained invisibly; visual clamp lives in .uy-clipboard-clamp. */}
        <span className="context-retainer" aria-hidden="true" />
        <div className="uy-inset-rim context-board-bed">
          <div className="uy-inset-rim-inner">
            {header ?? (
              <header
                className={
                  "context-header " +
                  (isCrimson
                    ? "context-header--crimson"
                    : "context-header--instrument")
                }
              >
                <div className="context-header-main">
                  {headerIcon && (
                    <div className="context-header-icon" aria-hidden="true">
                      {headerIcon}
                    </div>
                  )}
                  <div className="context-header-copy">
                    {headerEyebrow && (
                      <span className="context-header-eyebrow uy-engraved-sub">
                        {headerEyebrow}
                      </span>
                    )}
                    <span
                      id={titleId}
                      className="context-header-title uy-engraved-title"
                    >
                      {title}
                    </span>
                  </div>
                </div>
                <div className="context-header-actions">
                  {subtitle && (
                    <span
                      className="uy-header-engraved-plate uy-engraved-sub context-header-stamp"
                      aria-hidden="true"
                    >
                      {subtitle}
                    </span>
                  )}
                  {onClose && (
                    <button
                      type="button"
                      className="uy-close-btn"
                      aria-label="Close panel"
                      onClick={onClose}
                    >
                      ×
                    </button>
                  )}
                </div>
              </header>
            )}
            <div
              ref={surfaceRef}
              className={
                "uy-contained-surface " +
                (isPaper ? "uy-surface-paper " : "uy-surface-instrument ") +
                (showReadingTools
                  ? "uy-has-reading-tools"
                  : "uy-surface-no-tools") +
                (bodyClassName ? " " + bodyClassName : "")
              }
            >
              <div
                className={
                  "uy-layer-4-content " +
                  (isPaper ? "uy-paper-inner-frame" : "uy-instrument-frame")
                }
                style={{ zoom: magnification }}
              >
                {isPaper && paperHeaderLabel && (
                  <div className="uy-paper-header-rule">
                    <span>{paperHeaderLabel}</span>
                  </div>
                )}
                {children}
              </div>
              {showReadingTools && (
                <nav
                  className="uy-side-controls"
                  aria-label="Panel reading controls"
                >
                  <button
                    type="button"
                    className="uy-side-btn"
                    title="Magnify document"
                    aria-label="Magnify panel content"
                    disabled={magnification >= 1.2}
                    onClick={() =>
                      setMagnification((m) =>
                        Math.min(1.2, Math.round((m + 0.1) * 10) / 10),
                      )
                    }
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className="uy-side-btn"
                    title="Reduce document magnification"
                    aria-label="Reduce panel content magnification"
                    disabled={magnification <= 0.9}
                    onClick={() =>
                      setMagnification((m) =>
                        Math.max(0.9, Math.round((m - 0.1) * 10) / 10),
                      )
                    }
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className="uy-side-btn"
                    title="Return to top of document"
                    aria-label="Scroll panel to top"
                    onClick={() =>
                      surfaceRef.current?.scrollTo({
                        top: 0,
                        behavior: "instant",
                      })
                    }
                  >
                    <span aria-hidden="true">⌂</span>
                  </button>
                </nav>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const classes = ("uy-panel-wrapper uy-panel--" + kind + " " + className).trim();
  return as === "aside" ? (
    <aside
      className={classes}
      aria-label={ariaLabel}
      data-panel-kind={dataPanelKind}
    >
      {chrome}
    </aside>
  ) : (
    <section className={classes} aria-label={ariaLabel}>
      {chrome}
    </section>
  );
}
