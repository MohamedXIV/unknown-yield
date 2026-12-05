import { useRef, useState, type ReactNode } from "react";

/**
 * One physical construction for the game's real UI.
 *
 * The interactive content is mounted inside four distinct physical layers:
 * formed steel -> brass inset -> paper/instrument surface -> live React content.
 * The supplied standalone HTML is a visual *reference*, not a source of fake
 * expedition state. None of the frame elements issues game commands.
 */
export type IndustrialPanelKind =
  | "inspect"
  | "terminal"
  | "notebook"
  | "menu"
  | "configuration"
  | "expedition";

const DEFAULT_CLAMP_LABELS: Record<IndustrialPanelKind, string> = {
  inspect: "MK-IV · INSPECT",
  terminal: "TERM · UPLINK-01",
  notebook: "ARCHIVE BINDER F-01",
  menu: "DIRECTIVE SEAL · 04",
  configuration: "SYS · CONFIG-02",
  expedition: "FIELD OPS · ARCHIVE",
};

type Props = {
  as?: "aside" | "section";
  kind: IndustrialPanelKind;
  className?: string;
  ariaLabel?: string;
  dataPanelKind?: string;
  clampLabel?: string;
  title?: string;
  subtitle?: string;
  header?: ReactNode;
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
  clampLabel,
  title,
  subtitle,
  header,
  onClose,
  bodyClassName = "",
  children,
}: Props) {
  const paper = kind === "terminal" || kind === "notebook";
  const [magnification, setMagnification] = useState(1);
  const surfaceRef = useRef<HTMLDivElement>(null);
  // Reference buttons must never fake export/discovery state.
  const showReadingTools = as === "aside";
  const engravedClamp = clampLabel ?? DEFAULT_CLAMP_LABELS[kind];
  const chrome = (
    <>
      <div className="uy-clipboard-clamp" aria-hidden="true">
        <span className="uy-pin" />
        <span className="uy-clip-aperture uy-clamp-engraved">
          {engravedClamp}
        </span>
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
        {/* Legacy test hook is intentionally mounted but hidden. The actual
            visible hardware is the four-layer frame and steel clip above. */}
        <span className="context-retainer" aria-hidden="true" />
        <div className="uy-inset-rim context-board-bed">
          <div className="uy-inset-rim-inner">
            {header ?? (
              <header className="context-header">
                <span className="uy-engraved-title">{title}</span>
                {subtitle && (
                  <span
                    className="context-header-stamp uy-header-engraved-plate"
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
              </header>
            )}
            <div
              ref={surfaceRef}
              className={
                "uy-contained-surface " +
                (paper ? "uy-surface-paper" : "uy-surface-instrument") +
                (bodyClassName ? " " + bodyClassName : "")
              }
            >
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
              <div
                className={
                  "uy-layer-4-content " +
                  (paper ? "uy-paper-inner-frame" : "uy-instrument-frame")
                }
                style={{ zoom: magnification }}
              >
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
  const classes = "uy-panel-wrapper uy-panel--" + kind + " " + className;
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
