"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type {
  CommandResult,
  FactoryView,
  GameCommand,
  PlayerSnapshot,
} from "@site/sim-core";
import IndustrialPanelFrame from "./IndustrialPanelFrame";
import PosterArt from "./proclamation/PosterArt";
import { factoryContractPresentation } from "../game/factory-presentation";
import { machineStatusLabel } from "../game/machine-status";
import { knowledgeVisible, type KnowledgeFilter } from "../game/production-ux";

function useEscapeToClose(onClose: () => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onClose]);
}

/* ============================================================================
   1. DETAILED FACTORY WORK ORDER & MACHINE SERVICE SHEET
   ============================================================================ */

type WorkOrderProps = {
  factory: FactoryView;
  snapshot: PlayerSnapshot;
  factoryOpen: boolean;
  materialName: (id: string) => string;
  onToggleRoof: () => void;
  onCommand: (command: GameCommand) => CommandResult;
  onSelectMachine: (id: string) => void;
  onClose: () => void;
};

export function FactoryWorkOrderModal({
  factory,
  snapshot,
  factoryOpen,
  materialName,
  onToggleRoof,
  onCommand,
  onSelectMachine,
  onClose,
}: WorkOrderProps) {
  const { t } = useTranslation();
  useEscapeToClose(onClose);

  const [tab, setTab] = useState<"all" | "io" | "equipment" | "site">("all");
  const insideMachines = snapshot.machines.filter(
    (m) => m.factoryId === factory.id,
  );
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(
    () => insideMachines[0]?.id ?? null,
  );
  const selectedMachine =
    insideMachines.find((m) => m.id === selectedMachineId) ??
    insideMachines[0] ??
    null;

  const presentation = factoryContractPresentation(factory, materialName);
  const selectedDef = selectedMachine
    ? snapshot.definitions.find((d) => d.id === selectedMachine.definitionId)
    : undefined;
  const selectedFuelClass = selectedMachine?.fuelClassId
    ? snapshot.fuelClasses.find((f) => f.id === selectedMachine.fuelClassId)
    : undefined;

  const cellSize = Math.min(34, Math.floor(240 / Math.max(factory.width, factory.height)));
  const svgW = Math.max(160, factory.width * cellSize);
  const svgH = Math.max(120, factory.height * cellSize);

  return (
    <div
      className="uy-sheet-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wo-sheet-title"
        className="uy-sheet-modal"
      >
        <IndustrialPanelFrame
          kind="inspect"
          paper
          headerVariant="crimson"
          hideReadingTools
          titleId="wo-sheet-title"
          clampLabel={"WORK ORDER · F-" + factory.id.slice(1)}
          headerEyebrow={t("ui.menu.brand.authority")}
          title={"FACTORY " + factory.id.slice(1) + " · DETAILED WORK ORDER"}
          subtitle={"ORIGIN (" + factory.x + ", " + factory.y + ")"}
          paperHeaderLabel="ARCHITECTURAL SHELL & MACHINE ROSTER"
          onClose={onClose}
        >
          <div className="uy-wo-unit-bar">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div className="uy-wo-unit-badge">UNIT {factory.id}</div>
              <div>
                <div className="font-display uy-engraved-paper-title" style={{ fontSize: 17, fontWeight: 700, color: "#24170e" }}>
                  FACTORY ENCLOSURE WORK ORDER
                </div>
                <div className="font-mono-tech" style={{ fontSize: 10.5, color: "#594330" }}>
                  FOOTPRINT: {factory.width} × {factory.height} CELLS ·{" "}
                  {insideMachines.length}{" "}
                  {insideMachines.length === 1 ? "MACHINE" : "MACHINES"} ·{" "}
                  {factory.ports.length}{" "}
                  {factory.ports.length === 1 ? "PORT" : "PORTS"}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className={"uy-pill " + (factoryOpen ? "uy-pill--crimson" : "")}>
                {factoryOpen ? "ROOF OPEN" : "ROOF CLOSED"}
              </span>
              <button
                type="button"
                className="primary"
                style={{ width: "auto", margin: 0 }}
                onClick={onToggleRoof}
              >
                {factoryOpen ? "Close roof" : "Open interior"}
              </button>
            </div>
          </div>

          <div className="context-tabs" role="tablist" aria-label="Work order sections">
            <button
              type="button"
              className={tab === "all" ? "active" : ""}
              onClick={() => setTab("all")}
            >
              Full Work Order
            </button>
            <button
              type="button"
              className={tab === "io" ? "active" : ""}
              onClick={() => setTab("io")}
            >
              1. Boundary Throughput &amp; I/O
            </button>
            <button
              type="button"
              className={tab === "equipment" ? "active" : ""}
              onClick={() => setTab("equipment")}
            >
              2. Equipment &amp; Schematic ({insideMachines.length})
            </button>
            <button
              type="button"
              className={tab === "site" ? "active" : ""}
              onClick={() => setTab("site")}
            >
              3. Shell Reshape
            </button>
          </div>

          {(tab === "all" || tab === "io") && (
            <section className="uy-wo-section">
              <h3>1. Boundary Production &amp; Measured I/O Contract</h3>
              <div className="uy-sheet-grid">
                <div className="uy-col-7">
                  <p className="hint" style={{ marginTop: 0 }}>
                    <strong>{presentation.status}</strong> — {presentation.detail}
                  </p>
                  <div className="facts">
                    <div>
                      <span>Boundary Inputs</span>
                      <strong>
                        {presentation.inputs.length
                          ? presentation.inputs
                              .map((row) => `${row.name} (${row.unitsPerMinute}/m)`)
                              .join(", ")
                          : "None measured yet"}
                      </strong>
                    </div>
                    <div>
                      <span>Boundary Outputs</span>
                      <strong>
                        {presentation.outputs.length
                          ? presentation.outputs
                              .map((row) => `${row.name} (${row.unitsPerMinute}/m)`)
                              .join(", ")
                          : "None measured yet"}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="uy-col-5">
                  <div className="facts facts--triple" style={{ margin: 0 }}>
                    <div>
                      <span>Throughput</span>
                      <strong>{factory.contract.throughput.state.toUpperCase()}</strong>
                    </div>
                    <div>
                      <span>Cycle</span>
                      <strong>
                        {factory.contract.throughput.cycleTicks !== null
                          ? `${factory.contract.throughput.cycleTicks}t`
                          : "—"}
                      </strong>
                    </div>
                    <div>
                      <span>Machines</span>
                      <strong>{factory.contract.machineCount}</strong>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {(tab === "all" || tab === "equipment") && (
            <section className="uy-wo-section">
              <h3>2. Interior Blueprint Schematic &amp; Machine Service Sheet</h3>
              <div className="uy-sheet-grid">
                <div className="uy-col-7">
                  <div className="uy-schematic-box">
                    <div
                      className="font-mono-tech"
                      style={{
                        fontSize: 10,
                        color: "#dfc092",
                        marginBottom: 8,
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>INTERIOR GRID ({factory.width}×{factory.height})</span>
                      <span>CLICK MACHINE TO SERVICE</span>
                    </div>
                    <svg
                      viewBox={`0 0 ${svgW} ${svgH}`}
                      style={{
                        width: "100%",
                        maxHeight: 250,
                        background: "#0b1419",
                        border: "1px solid #3d5259",
                        borderRadius: 2,
                        display: "block",
                      }}
                    >
                      {Array.from({ length: factory.width + 1 }).map((_, ix) => (
                        <line
                          key={"vx-" + ix}
                          x1={ix * cellSize}
                          y1={0}
                          x2={ix * cellSize}
                          y2={factory.height * cellSize}
                          stroke="#20323a"
                          strokeWidth={1}
                        />
                      ))}
                      {Array.from({ length: factory.height + 1 }).map((_, iy) => (
                        <line
                          key={"hz-" + iy}
                          x1={0}
                          y1={iy * cellSize}
                          x2={factory.width * cellSize}
                          y2={iy * cellSize}
                          stroke="#20323a"
                          strokeWidth={1}
                        />
                      ))}
                      {factory.ports.map((port) => {
                        const px = (port.x - factory.x) * cellSize;
                        const py = (port.y - factory.y) * cellSize;
                        return (
                          <rect
                            key={port.id}
                            x={px + 2}
                            y={py + 2}
                            width={Math.max(8, cellSize - 4)}
                            height={Math.max(8, cellSize - 4)}
                            rx={2}
                            fill={port.role === "input" ? "#b8732a" : "#34d399"}
                            fillOpacity={0.35}
                            stroke={port.role === "input" ? "#dfc092" : "#34d399"}
                            strokeWidth={1.5}
                          />
                        );
                      })}
                      {insideMachines.map((m) => {
                        const mx = (m.x - factory.x) * cellSize;
                        const my = (m.y - factory.y) * cellSize;
                        const mw = m.width * cellSize;
                        const mh = m.height * cellSize;
                        const active = selectedMachine?.id === m.id;
                        return (
                          <g
                            key={m.id}
                            onClick={() => setSelectedMachineId(m.id)}
                            style={{ cursor: "pointer" }}
                          >
                            <rect
                              x={mx + 2}
                              y={my + 2}
                              width={Math.max(10, mw - 4)}
                              height={Math.max(10, mh - 4)}
                              rx={2}
                              fill={active ? "#8a2c22" : "#1c2d35"}
                              stroke={active ? "#f0c98d" : "#9e8c6e"}
                              strokeWidth={active ? 2 : 1.2}
                            />
                            <text
                              x={mx + mw / 2}
                              y={my + mh / 2 + 3}
                              textAnchor="middle"
                              fill="#f6ead7"
                              fontSize={Math.max(7, Math.min(9.5, cellSize * 0.27))}
                              fontFamily="monospace"
                              fontWeight="bold"
                            >
                              {t(m.nameKey).length <= 9
                                ? t(m.nameKey).toUpperCase()
                                : `${t(m.nameKey).slice(0, 8).toUpperCase()}…`}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                <div className="uy-col-5">
                  {selectedMachine ? (
                    <div className="uy-schematic-box">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 6,
                        }}
                      >
                        <strong
                          className="font-display"
                          style={{ fontSize: 16, color: "#f6ead7" }}
                        >
                          {t(selectedMachine.nameKey)}
                        </strong>
                        <span className="uy-pill">
                          {machineStatusLabel(selectedMachine.status)}
                        </span>
                      </div>
                      <div className="facts facts--triple">
                        <div>
                          <span>Condition</span>
                          <strong>{selectedMachine.physicalCondition}</strong>
                        </div>
                        <div>
                          <span>Integrity</span>
                          <strong>{Math.round(selectedMachine.integrity / 100)}%</strong>
                        </div>
                        <div>
                          <span>Wear</span>
                          <strong>{Math.round(selectedMachine.wear / 100)}%</strong>
                        </div>
                      </div>
                      <p className="hint" style={{ color: "#c2ced2" }}>
                        Cell ({selectedMachine.x}, {selectedMachine.y}) ·{" "}
                        {selectedFuelClass
                          ? `${t(selectedFuelClass.nameKey)} (${selectedDef?.fuel ?? 0}/batch)`
                          : "No fuel required"}
                      </p>
                      <div className="button-row">
                        <button
                          type="button"
                          className="secondary"
                          onClick={() =>
                            onCommand({
                              type: "setEnabled",
                              machineId: selectedMachine.id,
                              enabled: !selectedMachine.enabled,
                            })
                          }
                        >
                          {selectedMachine.enabled ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => {
                            onSelectMachine(selectedMachine.id);
                            onClose();
                          }}
                        >
                          Focus in Inspector
                        </button>
                      </div>
                      {selectedMachine.service && (
                        <button
                          type="button"
                          className="primary"
                          disabled={!selectedMachine.service.ready}
                          onClick={() =>
                            onCommand({
                              type: "serviceMachine",
                              machineId: selectedMachine.id,
                            })
                          }
                        >
                          Service Machine ({selectedMachine.service.units} parts)
                        </button>
                      )}
                      {selectedMachine.salvage && (
                        <button
                          type="button"
                          className="danger"
                          disabled={!selectedMachine.salvage.ready}
                          onClick={() =>
                            onCommand({
                              type: "salvageMachine",
                              machineId: selectedMachine.id,
                            })
                          }
                        >
                          Salvage Wrecked Unit
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="uy-card" style={{ margin: 0 }}>
                      <p className="hint" style={{ margin: 0 }}>
                        No machines installed inside this enclosure yet. Open the roof and place machines on the interior floor.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {(tab === "all" || tab === "site") && (
            <section className="uy-wo-section" style={{ marginBottom: 0 }}>
              <h3>3. Persistent Wall Reshape</h3>
              <p className="hint" style={{ marginTop: 0 }}>
                Adjust enclosure walls without moving interior coordinates or external ports implicitly.
              </p>
              <div className="button-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    onCommand({
                      type: "reshapeFactory",
                      factoryId: factory.id,
                      x: factory.x - 1,
                      y: factory.y,
                      width: factory.width + 1,
                      height: factory.height,
                    })
                  }
                >
                  Expand west (+1)
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    onCommand({
                      type: "reshapeFactory",
                      factoryId: factory.id,
                      x: factory.x,
                      y: factory.y,
                      width: factory.width + 1,
                      height: factory.height,
                    })
                  }
                >
                  Expand east (+1)
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    onCommand({
                      type: "reshapeFactory",
                      factoryId: factory.id,
                      x: factory.x,
                      y: factory.y - 1,
                      width: factory.width,
                      height: factory.height + 1,
                    })
                  }
                >
                  Expand north (+1)
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    onCommand({
                      type: "reshapeFactory",
                      factoryId: factory.id,
                      x: factory.x,
                      y: factory.y,
                      width: factory.width,
                      height: factory.height + 1,
                    })
                  }
                >
                  Expand south (+1)
                </button>
              </div>
            </section>
          )}
        </IndustrialPanelFrame>
      </div>
    </div>
  );
}

/* ============================================================================
   2. EXPANDED COMPANY TERMINAL (CARGO MANIFEST, DOCKS, DIRECTIVES & POSTER)
   ============================================================================ */

type ExpandedTerminalProps = {
  snapshot: PlayerSnapshot;
  terminalTitle: string;
  terminalSubtitle: string;
  materialName: (id: string) => string;
  terminalQuantity: (id: string) => number;
  onCommand: (command: GameCommand) => CommandResult;
  onClose: () => void;
};

export function ExpandedTerminalModal({
  snapshot,
  terminalTitle,
  terminalSubtitle,
  materialName,
  terminalQuantity,
  onCommand,
  onClose,
}: ExpandedTerminalProps) {
  const { t } = useTranslation();
  useEscapeToClose(onClose);

  const [view, setView] = useState<"manifest" | "docks" | "directives">("manifest");
  const manifestTotal = Object.values(snapshot.shipmentManifest).reduce(
    (sum, n) => sum + n,
    0,
  );
  const estCompensation = snapshot.exchange.reduce(
    (sum, listing) =>
      sum +
      (snapshot.shipmentManifest[listing.materialId] ?? 0) *
        listing.compensationPerUnit,
    0,
  );

  return (
    <div
      className="uy-sheet-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exp-term-title"
        className="uy-sheet-modal"
      >
        <IndustrialPanelFrame
          kind="terminal"
          paper
          headerVariant="crimson"
          hideReadingTools
          titleId="exp-term-title"
          clampLabel="TERMINAL UPLINK · 01"
          headerEyebrow={t("ui.menu.brand.authority")}
          title={terminalTitle.toUpperCase()}
          subtitle={terminalSubtitle}
          paperHeaderLabel="LOGISTICS, FREIGHT & ALLOCATION CONSOLE"
          onClose={onClose}
        >
          <div className="uy-sheet-grid">
            <div className="uy-col-3">
              <div className="uy-terminal-nav-card">
                <div style={{ borderBottom: "1px solid #3d5259", paddingBottom: 8 }}>
                  <div className="font-mono-tech" style={{ fontSize: 9, color: "#c7b28f" }}>
                    ORBITAL UPLINK STATUS
                  </div>
                  <div className="font-display uy-engraved-title" style={{ fontSize: 17, fontWeight: 700, color: "#f4e8d3" }}>
                    {terminalTitle}
                  </div>
                  <div className="font-mono-tech" style={{ fontSize: 10, color: "#9be0ba", marginTop: 3 }}>
                    ● {snapshot.company.standing.toUpperCase()} · {snapshot.debt} DEBT ·{" "}
                    {snapshot.exported} EXPORTED
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <button
                    type="button"
                    className={"uy-terminal-nav-btn" + (view === "manifest" ? " active" : "")}
                    onClick={() => setView("manifest")}
                  >
                    <span>1. Cargo &amp; Manifest</span>
                    <span>{manifestTotal}</span>
                  </button>
                  <button
                    type="button"
                    className={"uy-terminal-nav-btn" + (view === "docks" ? " active" : "")}
                    onClick={() => setView("docks")}
                  >
                    <span>2. Docks &amp; Imports</span>
                    <span>{snapshot.terminalModules.length}</span>
                  </button>
                  <button
                    type="button"
                    className={"uy-terminal-nav-btn" + (view === "directives" ? " active" : "")}
                    onClick={() => setView("directives")}
                  >
                    <span>3. Work &amp; Directives</span>
                    <span>{snapshot.opportunities.length}</span>
                  </button>
                </div>

                <div
                  className="font-mono-tech"
                  style={{
                    padding: 9,
                    background: "#0c1519",
                    border: "1px solid #3d5259",
                    borderRadius: 3,
                    fontSize: 10,
                    color: "#9ab0b8",
                    lineHeight: 1.45,
                  }}
                >
                  <strong style={{ color: "#dfc092", display: "block", marginBottom: 3 }}>
                    PHYSICAL CONSERVATION
                  </strong>
                  Manifest numbers reserve staged goods only; materials stay on site until dispatched.
                </div>
              </div>
            </div>

            <div className="uy-col-6">
              {view === "manifest" && (
                <div>
                  <h3 style={{ marginTop: 0 }}>Staged Freight &amp; Manifest Allocation</h3>
                  {snapshot.materials.map((material) => {
                    const listing = snapshot.exchange.find(
                      (entry) => entry.materialId === material.id,
                    );
                    const staged =
                      material.id === snapshot.map.buildMaterial
                        ? snapshot.stock[material.id] ?? 0
                        : terminalQuantity(material.id);
                    const maxQty = Math.min(
                      terminalQuantity(material.id),
                      snapshot.map.terminalShipmentCapacity,
                    );
                    const manifestQty = snapshot.shipmentManifest[material.id] ?? 0;
                    const handlingLocked =
                      listing?.handling !== null &&
                      listing?.handling !== undefined &&
                      !listing.handling.unlocked;
                    const policy = snapshot.policies[material.id] ?? "keep";
                    return (
                      <div className="manifest-row" key={material.id}>
                        <div className="manifest-row-head">
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                            <i
                              style={{
                                display: "inline-block",
                                width: 9,
                                height: 9,
                                transform: "rotate(45deg)",
                                background: material.color,
                                border: "1px solid rgba(0,0,0,0.45)",
                              }}
                            />
                            {t(material.nameKey)}
                          </span>
                          <span>
                            {listing
                              ? `${listing.compensationPerUnit} fuel/u · ${Math.round(
                                  listing.demandBps / 100,
                                )}%`
                              : "Local reserve"}
                          </span>
                        </div>
                        <div className="manifest-row-meta">
                          <span>
                            On hand: <b>{staged}</b> ({material.handlingState})
                          </span>
                          {listing?.handling && (
                            <span>
                              {listing.handling.unlocked
                                ? t(listing.handling.nameKey) + " ready"
                                : t(listing.handling.nameKey) + " locked"}
                            </span>
                          )}
                        </div>
                        <div className="manifest-row-controls">
                          {listing && material.id !== snapshot.map.buildMaterial && (
                            <div className="uy-stepper">
                              <button
                                type="button"
                                aria-label={"Decrease " + t(material.nameKey)}
                                disabled={handlingLocked || manifestQty <= 0}
                                onClick={() =>
                                  onCommand({
                                    type: "setShipmentQuantity",
                                    materialId: material.id,
                                    quantity: Math.max(0, manifestQty - 1),
                                  })
                                }
                              >
                                −
                              </button>
                              <input
                                type="number"
                                min={0}
                                max={maxQty}
                                disabled={handlingLocked || terminalQuantity(material.id) === 0}
                                aria-label={t("ui.terminal.shipment.quantity", {
                                  material: t(material.nameKey),
                                })}
                                value={manifestQty}
                                onChange={(e) =>
                                  onCommand({
                                    type: "setShipmentQuantity",
                                    materialId: material.id,
                                    quantity: Math.max(
                                      0,
                                      Math.floor(Number(e.target.value) || 0),
                                    ),
                                  })
                                }
                              />
                              <button
                                type="button"
                                aria-label={"Increase " + t(material.nameKey)}
                                disabled={handlingLocked || manifestQty >= maxQty}
                                onClick={() =>
                                  onCommand({
                                    type: "setShipmentQuantity",
                                    materialId: material.id,
                                    quantity: Math.min(maxQty, manifestQty + 1),
                                  })
                                }
                              >
                                +
                              </button>
                            </div>
                          )}
                          <select
                            aria-label={"Auto policy for " + t(material.nameKey)}
                            value={policy}
                            onChange={(e) =>
                              onCommand({
                                type: "setPolicy",
                                materialId: material.id,
                                policy: e.target.value as "keep" | "export",
                              })
                            }
                            style={{
                              marginLeft: "auto",
                              padding: "5px 8px",
                              background: "#f4e8d4",
                              border: "1px solid #8c7554",
                              borderRadius: 3,
                              color: "#24170e",
                              fontSize: 11,
                            }}
                          >
                            <option value="keep">Keep in reserve</option>
                            <option value="export">Auto-export eligible</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {view === "docks" && (
                <div>
                  <h3 style={{ marginTop: 0 }}>{t("ui.terminal.modules.heading")}</h3>
                  {snapshot.terminalModules.map((mod) => (
                    <article className="observation" key={mod.id}>
                      <div className="module-card-head">
                        <strong className="font-display">{t(mod.nameKey)}</strong>
                        <small>{mod.installed ? "INSTALLED" : "UNINSTALLED"}</small>
                      </div>
                      <p>
                        Cargo:{" "}
                        {mod.contents.materialId
                          ? `${mod.contents.quantity} ${materialName(mod.contents.materialId)}`
                          : "Empty"}
                      </p>
                      <button
                        type="button"
                        className="secondary"
                        style={{ width: "auto", margin: "4px 0 0" }}
                        disabled={mod.installed ? !mod.canRemove : !mod.canInstall}
                        onClick={() =>
                          onCommand({
                            type: mod.installed
                              ? "removeTerminalModule"
                              : "installTerminalModule",
                            definitionId: mod.id,
                          })
                        }
                      >
                        {mod.installed ? "Remove module" : "Install module"}
                      </button>
                    </article>
                  ))}

                  <h3>{t("ui.terminal.import.heading")}</h3>
                  {snapshot.importSupplies.map((supply) => (
                    <article className="observation" key={supply.id}>
                      <div className="module-card-head">
                        <strong className="font-display">{t(supply.nameKey)}</strong>
                        <small>{supply.fuelCost} fuel · ×{supply.quantity}</small>
                      </div>
                      <p>{t(supply.briefKey)}</p>
                      <button
                        type="button"
                        className="secondary"
                        style={{ width: "auto", margin: "4px 0 0" }}
                        disabled={!supply.eligible}
                        onClick={() =>
                          onCommand({ type: "requestImport", supplyId: supply.id })
                        }
                      >
                        Request {materialName(supply.materialId)}
                      </button>
                    </article>
                  ))}
                </div>
              )}

              {view === "directives" && (
                <div>
                  <h3 style={{ marginTop: 0 }}>{t("ui.terminal.milestones.heading")}</h3>
                  {snapshot.milestones.map((ms) => (
                    <article className="observation" key={ms.id}>
                      <small>{ms.completed ? "COMPLETED" : "PENDING"}</small>
                      <h3 style={{ margin: "3px 0" }}>{t(ms.nameKey)}</h3>
                      <p>{t(ms.hintKey)}</p>
                    </article>
                  ))}
                  <h3>{t("ui.terminal.opportunities.heading")}</h3>
                  {snapshot.opportunities.length ? (
                    snapshot.opportunities.map((opp) => (
                      <article className="opportunity" key={opp.id}>
                        <small>{opp.kind.toUpperCase()} · +{opp.rewardFuel} FUEL</small>
                        <h3 style={{ margin: "3px 0" }}>{t(opp.nameKey)}</h3>
                        <p>{t(opp.briefKey)}</p>
                      </article>
                    ))
                  ) : (
                    <p className="hint">{t("ui.terminal.opportunities.none")}</p>
                  )}
                  <h3>{t("ui.terminal.assistance.heading")}</h3>
                  {snapshot.assistance.map((pkg) => (
                    <article className="observation" key={pkg.id}>
                      <div className="module-card-head">
                        <strong className="font-display">{t(pkg.nameKey)}</strong>
                        <small>+{pkg.grantFuel} fuel · obl. {pkg.nextObligationFuel}</small>
                      </div>
                      <p>{t(pkg.briefKey)}</p>
                      <button
                        type="button"
                        className="primary"
                        style={{ width: "auto", margin: "4px 0 0" }}
                        disabled={!pkg.eligible}
                        onClick={() =>
                          onCommand({ type: "assistance", packageId: pkg.id })
                        }
                      >
                        Accept Assistance Package
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="uy-col-3" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="uy-manifest-summary-card">
                <div
                  className="font-mono-tech"
                  style={{ fontSize: 10, fontWeight: 700, color: "#7c261d", letterSpacing: "0.1em" }}
                >
                  PENDING SHIPMENT MANIFEST
                </div>
                <div className="facts" style={{ margin: "8px 0" }}>
                  <div>
                    <span>Cargo</span>
                    <strong>
                      {manifestTotal} / {snapshot.map.terminalShipmentCapacity}
                    </strong>
                  </div>
                  <div>
                    <span>Est. Return</span>
                    <strong>+{estCompensation} fuel</strong>
                  </div>
                </div>
                <button
                  type="button"
                  className="danger"
                  style={{ margin: 0 }}
                  disabled={manifestTotal === 0}
                  onClick={() => onCommand({ type: "dispatchShipment" })}
                >
                  {t("ui.terminal.shipment.dispatch")}
                </button>
              </div>

              <div className="uy-poster-inset">
                <div
                  style={{
                    background: "#b43a28",
                    color: "#f4e9cc",
                    padding: "6px 10px",
                    fontFamily: "var(--uy-font-display)",
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                  }}
                >
                  MATERIALS TODAY. ORBIT TOMORROW.
                </div>
                <div style={{ aspectRatio: "16 / 9" }}>
                  <PosterArt scene="expansion" />
                </div>
              </div>
            </div>
          </div>
        </IndustrialPanelFrame>
      </div>
    </div>
  );
}

/* ============================================================================
   3. FIELD NOTEBOOK DOUBLE-PAGE ARCHIVAL EVIDENCE BINDER SPREAD
   Strictly preserves the Hidden Knowledge Invariant (zero unconfirmed spoilers)
   ============================================================================ */

type BinderProps = {
  snapshot: PlayerSnapshot;
  initialFilter: KnowledgeFilter;
  materialName: (id: string) => string;
  capabilityNames: (ids: string[]) => string;
  onClose: () => void;
};

type BinderRecord =
  | { kind: "entry"; key: string; entry: PlayerSnapshot["knowledgeEntries"][number] }
  | { kind: "hazard"; key: string; hazard: PlayerSnapshot["hazardEvidence"][number] };

export function NotebookBinderModal({
  snapshot,
  initialFilter,
  materialName,
  capabilityNames,
  onClose,
}: BinderProps) {
  const { t } = useTranslation();
  useEscapeToClose(onClose);

  const [filter, setFilter] = useState<KnowledgeFilter>(initialFilter);

  const records: BinderRecord[] = [
    ...snapshot.hazardEvidence
      .filter(() => knowledgeVisible(filter, "hazard"))
      .map((hazard) => ({
        kind: "hazard" as const,
        key: "hazard-" + hazard.id,
        hazard,
      })),
    ...snapshot.knowledgeEntries
      .filter((entry) =>
        knowledgeVisible(
          filter,
          entry.state === "hinted" ? "hinted" : "confirmed",
        ),
      )
      .map((entry) => ({
        kind: "entry" as const,
        key: entry.id,
        entry,
      })),
  ];

  const [selectedKey, setSelectedKey] = useState<string | null>(
    () => records[0]?.key ?? null,
  );
  const selectedRecord =
    records.find((r) => r.key === selectedKey) ?? records[0] ?? null;

  const focusMaterialId = selectedRecord
    ? selectedRecord.kind === "hazard"
      ? selectedRecord.hazard.inputId
      : selectedRecord.entry.inputId
    : null;
  const focusMaterial = focusMaterialId
    ? snapshot.materials.find((m) => m.id === focusMaterialId)
    : undefined;
  const focusListing = focusMaterialId
    ? snapshot.exchange.find((e) => e.materialId === focusMaterialId)
    : undefined;

  return (
    <div
      className="uy-sheet-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="binder-sheet-title"
        className="uy-sheet-modal"
      >
        <IndustrialPanelFrame
          kind="notebook"
          paper
          headerVariant="crimson"
          hideReadingTools
          titleId="binder-sheet-title"
          clampLabel="ARCHIVE BINDER · LOG"
          headerEyebrow="DIRECTORATE REGISTRY OF APPLIED MATERIALS"
          title="FIELD NOTEBOOK · DOUBLE-PAGE EVIDENCE SPREAD"
          subtitle="NO RECIPE SPOILERS"
          paperHeaderLabel="EMPIRICAL LABORATORY LOG · AUTHORITATIVE TRUTH SEPARATED"
          onClose={onClose}
        >
          <div className="uy-sheet-grid" style={{ alignItems: "stretch" }}>
            <div className="uy-col-4 uy-binder-column uy-binder-column--divider">
              <div className="context-tabs" style={{ marginBottom: 6 }}>
                {(
                  [
                    ["all", "All"],
                    ["confirmed", "Confirmed"],
                    ["open", "Open"],
                    ["hazards", "Hazards"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={filter === id ? "active" : ""}
                    onClick={() => setFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 330, overflowY: "auto" }}>
                {records.map((rec) => {
                  const active = selectedRecord?.key === rec.key;
                  const title =
                    rec.kind === "hazard"
                      ? t(rec.hazard.nameKey)
                      : materialName(rec.entry.inputId);
                  const badge =
                    rec.kind === "hazard"
                      ? "HAZARD"
                      : rec.entry.state === "hinted"
                        ? "OPEN TRIAL"
                        : "CONFIRMED";
                  return (
                    <button
                      key={rec.key}
                      type="button"
                      className={"uy-binder-entry-btn" + (active ? " active" : "")}
                      onClick={() => setSelectedKey(rec.key)}
                    >
                      <div
                        className="font-mono-tech"
                        style={{ fontSize: 9, fontWeight: 700, color: "#7c261d" }}
                      >
                        {badge}
                      </div>
                      <strong className="font-display" style={{ fontSize: 14 }}>
                        {title}
                      </strong>
                    </button>
                  );
                })}
                {records.length === 0 && (
                  <p className="hint">No recorded entries match the current filter.</p>
                )}
              </div>

              <div className="uy-card" style={{ marginTop: "auto" }}>
                <p className="font-serif-field" style={{ margin: 0, fontSize: 11 }}>
                  <strong>Hidden Knowledge Invariant:</strong> Hinted trials record the attempted input and setup only — unconfirmed output identities stay unnamed until demonstrated.
                </p>
              </div>
            </div>

            <div className="uy-col-4 uy-binder-column uy-binder-column--divider">
              {selectedRecord ? (
                selectedRecord.kind === "entry" ? (
                  <>
                    <div className="eyebrow">
                      {selectedRecord.entry.state === "hinted"
                        ? t("ui.evidence.unconfirmed")
                        : selectedRecord.entry.initial
                          ? t("ui.evidence.known-method")
                          : t("ui.evidence.observed")}
                    </div>
                    <h2 className="font-serif-field uy-engraved-paper-title" style={{ margin: 0, fontSize: 21 }}>
                      {materialName(selectedRecord.entry.inputId)}
                    </h2>
                    <div className="uy-schematic-box">
                      <div className="font-mono-tech" style={{ fontSize: 9, color: "#dfc092", marginBottom: 4 }}>
                        OBSERVED PROCESS CHAIN
                      </div>
                      <div className="font-mono-tech" style={{ fontSize: 12, fontWeight: 700, color: "#f4e7d3" }}>
                        {materialName(selectedRecord.entry.inputId)} →{" "}
                        {t(
                          snapshot.operations.find(
                            (o) => o.id === selectedRecord.entry.operationId,
                          )?.nameKey ?? "",
                        ) || selectedRecord.entry.operationId}
                        {selectedRecord.entry.setupNameKey
                          ? ` (${t(selectedRecord.entry.setupNameKey)})`
                          : ""}{" "}
                        →{" "}
                        {selectedRecord.entry.state === "confirmed" &&
                        selectedRecord.entry.outputId
                          ? materialName(selectedRecord.entry.outputId)
                          : "Unconfirmed outcome"}
                      </div>
                    </div>
                    <p className="font-serif-field" style={{ fontSize: 12.5, lineHeight: 1.55 }}>
                      {selectedRecord.entry.textKey
                        ? t(selectedRecord.entry.textKey)
                        : "Observe a completed physical batch inside an unlocked processing machine to confirm this outcome."}
                    </p>
                    <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="font-mono-tech" style={{ fontSize: 9.5, color: "#594330" }}>
                        {selectedRecord.entry.observedAt
                          ? `CELL (${selectedRecord.entry.observedAt.x}, ${selectedRecord.entry.observedAt.y})`
                          : "DIRECTORATE ARCHIVE"}
                      </span>
                      <span className="uy-rubber-stamp">KNOWLEDGE SERVES PRODUCTION</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="eyebrow">
                      HAZARD EVIDENCE · {t(selectedRecord.hazard.classNameKey)}
                    </div>
                    <h2 className="font-serif-field uy-engraved-paper-title" style={{ margin: 0, fontSize: 21 }}>
                      {t(selectedRecord.hazard.nameKey)}
                    </h2>
                    <p className="font-serif-field" style={{ fontSize: 12.5 }}>
                      {t(selectedRecord.hazard.textKey)}
                    </p>
                    <div className="uy-card">
                      <small className="eyebrow">{t("ui.evidence.safer-next-test")}</small>
                      <p style={{ margin: "4px 0 0" }}>{t(selectedRecord.hazard.saferHintKey)}</p>
                    </div>
                  </>
                )
              ) : (
                <p className="hint">Select an entry on the left to inspect its empirical record.</p>
              )}
            </div>

            <div className="uy-col-4 uy-binder-column">
              <div className="eyebrow">MATERIAL &amp; CONTAINMENT SHEET</div>
              {focusMaterial ? (
                <>
                  <h2 className="font-serif-field uy-engraved-paper-title" style={{ margin: 0, fontSize: 19 }}>
                    {t(focusMaterial.nameKey)}
                  </h2>
                  <div className="facts">
                    <div>
                      <span>Handling State</span>
                      <strong>{focusMaterial.handlingState.toUpperCase()}</strong>
                    </div>
                    <div>
                      <span>Freight Compensation</span>
                      <strong>
                        {focusListing
                          ? `${focusListing.compensationPerUnit} fuel/unit`
                          : "Local only"}
                      </strong>
                    </div>
                  </div>
                  <div className="uy-card">
                    <small className="eyebrow">Required Containment</small>
                    <p style={{ margin: "4px 0 0" }}>
                      {focusMaterial.requiredContainment.length
                        ? capabilityNames(focusMaterial.requiredContainment)
                        : "Standard atmospheric containment"}
                    </p>
                  </div>
                </>
              ) : (
                <p className="hint">Field properties populate as materials enter the expedition record.</p>
              )}

              {snapshot.knowledgeInsights.length > 0 && (
                <div>
                  <h3>{t("ui.knowledge.insights.heading")}</h3>
                  {snapshot.knowledgeInsights.slice(0, 3).map((insight) => (
                    <article className="observation" key={insight.id}>
                      <small>{materialName(insight.materialId)}</small>
                      <p style={{ margin: "3px 0 0" }}>{t(insight.textKey)}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </IndustrialPanelFrame>
      </div>
    </div>
  );
}
