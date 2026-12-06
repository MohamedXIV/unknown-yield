"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { i18n, setRuntimeContentLocale } from "../game/i18n";
import { locationText } from "../game/location";
import {
  enqueueProclamations,
  notifyProclamation,
  proclamationsBetween,
  proclamationText,
  type Proclamation,
} from "../game/proclamations";
import { ProclamationBanner, ProclamationModal } from "./proclamation/ProclamationView";
import { siteChoices } from "@site/content/sites";
import { entityIdentity } from "../game/identity";
import EquipmentIdentity from "./EquipmentIdentity";
import {
  clearRuntimePack,
  loadRuntimePack,
  MAX_RUNTIME_PACK_BYTES,
  parseRuntimePack,
  saveRuntimePack,
  type RuntimePack,
} from "../game/runtime-content";
import { machineStatusLabel } from "../game/machine-status";
import { factoryContractPresentation } from "../game/factory-presentation";
import { beltArms, type PlayerSnapshot } from "@site/sim-core";
import type {
  GameCommand,
  CommandResult,
  Inventory,
  MachineStatus,
} from "@site/sim-core";
import { Session } from "../game/session";
import type { ArchiveListing } from "../game/save-archive";
import {
  BUILD_PALETTE,
  DEFAULT_MODE,
  armBuildGroupHold,
  additionalStorageTools,
  buildContextShortcutForTool,
  effectiveBuildGroupPrimary,
  rememberBuildGroupTool,
  resolveBuildShortcut,
  toolGroupFor,
  TOOL_GROUPS,
  TOOL_HOTKEYS,
  toggleFactoryOpen,
  type ToolGroupId,
  type WorldMode,
  type Tool,
} from "../game/interaction";
import { shortcutKey } from "../game/keyboard";
import { onboardingBeat, type OnboardingSignals } from "../game/onboarding";
import {
  knowledgeOverview,
  knowledgeVisible,
  selectionOverview,
  terminalOverview,
  incidentRecoveryAdvice,
  type KnowledgeFilter,
} from "../game/production-ux";
import {
  finishBrowserMetric,
  installBrowserPerformanceDiagnostics,
  startBrowserMetric,
} from "../game/performance";
import {
  CAMERA_TUNING_BOUNDS,
  DEFAULT_GAME_PREFERENCES,
  loadGamePreferences,
  normalizeGamePreferences,
  saveGamePreferences,
  type GamePreferences,
} from "../game/preferences";
import GameHost from "./GameHost";
import ExpeditionArchive from "./ExpeditionArchive";
import MainMenu from "./MainMenu";
import IndustrialPanelFrame from "./IndustrialPanelFrame";
import {
  FactoryWorkOrderModal,
  ExpandedTerminalModal,
  NotebookBinderModal,
} from "./ExpandedSheets";
import { sampleBuildTool } from "../game/tool-sampling";
import { previewDismantleArea, sameDismantleAreaReview } from "../game/dismantle-review";
import { classifyDismantleEntity, dismantleEntityGeometry } from "../game/dismantle-selection";
import type { DismantleSelectionMode, DismantleSelectionRequest } from "../game/dismantle-selection";
function Glyph({ type, size = 20 }: { type: string; size?: number }) {
  const paths: Record<string, string> = {
    "elevated-solid": "M3 17h18 M5 17V8 M19 17V8 M5 8h14 M9 8V5 M15 8V5",
    "underground-solid": "M3 7h5l2 5-2 5H3 M21 7h-5l-2 5 2 5h5 M8 12h8",
    "underground-liquid": "M3 7h5l2 5-2 5H3 M21 7h-5l-2 5 2 5h5 M12 9c-2 3-3 4-3 6a3 3 0 0 0 6 0c0-2-1-3-3-6z",
    "pressure-line": "M3 8h18 M3 16h18 M8 5v14 M16 5v14",
    "pressure-vessel":
      "M8 3h8v2c5 1 5 17 0 18H8C3 22 3 6 8 5z M6 9h12 M6 17h12",
    compressor: "M3 12h4 M17 12h4 M7 5h10v14H7z M10 9h4 M10 15h4",
    pipe: "M3 6h9v12h9 M3 10h5v12h13",
    tank: "M5 5c0-4 14-4 14 0v14c0 4-14 4-14 0z M5 5c0 4 14 4 14 0",
    pump: "M3 12h5 M16 12h5 M8 8h8v8H8z M10 10l4 2-4 2",
    select: "M5 3l14 10-7 1-3 7z",
    extractor: "M5 21V4h13 M6 7h10 M15 4v14 M12 10l6 3-6 3 6 3",
    factory: "M3 21V9l6 4V7l6 5V4h5v17z M7 17h2 M12 17h2 M17 17h1",
    crusher: "M3 4h18l-5 8v8H8v-8z M9 7l3 3 3-3",
    furnace:
      "M5 21V8h14v13z M8 4h8 M12 10c0 4-3 3-3 6a3 3 0 0 0 6 0c0-2-2-3-3-6z",
    depot: "M4 9h16v11H4z M4 13h16 M9 9v11 M15 9v11",
    belt: "M3 6h18v12H3z M6 9l4 3-4 3 M13 9l4 3-4 3",
    port: "M3 4v16 M21 4v16 M5 12h14 M13 7l6 5-6 5",
    demolish: "M5 4l15 15 M15 3l6 6-7 7-6-6z M3 21l6-6",
    book: "M3 4h6l3 2 3-2h6v16h-6l-3 2-3-2H3z M12 6v16",
    terminal: "M4 5h16v12H4z M8 21h8 M12 17v4 M7 8l3 3-3 3 M12 14h5",
    menu: "M4 6h16 M4 12h16 M4 18h16",
    settings:
      "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M4.93 4.93l2.12 2.12 M16.95 16.95l2.12 2.12 M2 12h3 M19 12h3 M4.93 19.07l2.12-2.12 M16.95 7.05l2.12-2.12",
    save: "M3 3h15l3 3v15H3z M7 3v6h10V3 M7 21v-8h10v8",
    home: "M3 11l9-8 9 8 M5 10v11h14V10 M9 21v-7h6v7",
    pause: "M8 4v16 M16 4v16",
    play: "M6 3l15 9-15 9z",
    roof: "M2 12l10-9 10 9 M5 10v11h14V10",
    fuel: "M12 2c0 6-7 8-7 14a7 7 0 0 0 14 0c0-4-3-7-3-7s1 6-3 6c2-5-1-13-1-13z",
    plates: "M3 7l9-5 9 5-9 5z M3 12l9 5 9-5 M3 17l9 5 9-5",
    export: "M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8",
    help: "M9 8a3 3 0 1 1 6 0c0 3-3 3-3 6 M12 18h.01",
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[type] ?? paths.factory} />
    </svg>
  );
}
const genericNames: Record<string, string> = {
  "elevated-solid": "Elevated gantry",
  "underground-solid": "Underground belt",
  "underground-liquid": "Underground pipe",
  select: "Inspect",
  factory: "Factory",
  belt: "Belt",
  port: "Wall port",
  demolish: "Dismantle",
};
const descriptions: Partial<Record<Tool, string>> = {
  "elevated-solid":
    "Drag a visible raised solid route. Deck spans cross low logistics, while ground supports must land on clear cells.",
  "underground-solid":
    "Drag between two surface portals. One solid unit remains physically in transit until it reaches an unblocked exit.",
  "underground-liquid":
    "Drag between two surface portals. Uses the selected pipe containment profile and ordinary liquid transfer limits.",
  select:
    "Click equipment to inspect. Drag with the right mouse button to pan.",
  extractor:
    "Place entirely on a surface deposit. The arrow marks its output belt cell.",
  "deep-extractor":
    "Reach discovered deep deposits that the basic extractor cannot access. Uses more fuel per extraction batch.",
  factory: "Drag a rectangle, 6–20 cells per side. Click for a 6×6 factory.",
  crusher: "Place inside a factory. Cyan is input; gold is output.",
  furnace: "Place inside a factory.",
  "sealed-furnace": "Place inside a factory.",
  "oversealed-furnace":
    "Place inside a factory. This setup is intentionally experimental.",
  "relief-furnace":
    "Place inside a factory. Pressure-relief baffling is learned from a prior jam.",
  depot:
    "Place on clear ground. Belts move any material in and out until full.",
  belt: "Drag a ground path. On an L turn, R switches the corner order. Click for one cell; R rotates its direction.",
  port: "Place on a factory wall. R changes flow direction. Add a belt on the port.",
  demolish:
    "Click a structure to reclaim it and its contents. Stop active machines first.",
};
function GameClientInner() {
  const uiRenderStartedAt = startBrowserMetric();
  const { t } = useTranslation();
  const dismantleReasonLabel = (reason?: string) => {
    if (!reason) return "";
    const key = `ui.dismantle.reason.${reason}`;
    const translated = t(key);
    return translated === key ? reason : translated;
  };
  const [session] = useState(() => new Session()),
    [snapshot, setSnapshot] = useState(() => session.snapshot());
  const [screen, setScreen] = useState<"menu" | "game">("menu");
  const [returnPrompt, setReturnPrompt] = useState(false);
  const [mode, setMode] = useState<WorldMode>(DEFAULT_MODE),
    [panel, setPanel] = useState<
      | "selection"
      | "knowledge"
      | "terminal"
      | "configuration"
      | "menu"
      | null
    >(null),
    [knowledgeFilter, setKnowledgeFilter] =
      useState<KnowledgeFilter>("all"),
    [activeTerminalTab, setActiveTerminalTab] = useState<
      "work" | "handling" | "shipment" | "company"
    >("work"),
    [expandedSheet, setExpandedSheet] = useState<
      "work-order" | "terminal" | "notebook" | null
    >(null);
  const [notice, setNotice] = useState<CommandResult | null>(null),
    [paused, setPaused] = useState(true),
    [guide, setGuide] = useState(true),
    [homeToken, setHomeToken] = useState(0),
    [openToolGroup, setOpenToolGroup] = useState<ToolGroupId | null>(null),
    [preferences, setPreferences] = useState<GamePreferences>(
      DEFAULT_GAME_PREFERENCES,
    ),
    [activePack, setActivePack] = useState<RuntimePack | null>(null),
    [pendingPack, setPendingPack] = useState<RuntimePack | null>(null),
    [packReady, setPackReady] = useState(false),
    [archiveView, setArchiveView] = useState<ArchiveListing | null>(null),
    [archiveError, setArchiveError] = useState<string | null>(null),
    [loadableSlotIds, setLoadableSlotIds] = useState<string[]>([]),
    [resumeSlotId, setResumeSlotId] = useState<string | null>(null),
    [keyboardAreaOpen, setKeyboardAreaOpen] = useState(false),
    [keyboardBounds, setKeyboardBounds] = useState({ fromX: 0, fromY: 0, toX: 0, toY: 0 });
  const cancelGroupHold = useRef<(() => void) | null>(null);
  const dismantleDialog = useRef<HTMLDivElement>(null);
  const suppressGroupClick = useRef<ToolGroupId | null>(null);
  const keyboardGroupHold = useRef<{
    groupId: ToolGroupId;
    shortcut: string;
    held: boolean;
    cancel: () => void;
  } | null>(null);
  const buildKeyboardContext = useRef<{
    openToolGroup: ToolGroupId | null;
    setTool: (tool: Tool) => void;
    chooseGroupTool: (tool: Tool) => void;
    groupPrimary: (groupId: ToolGroupId) => Tool;
  } | null>(null);
  const [onboarding, setOnboarding] = useState<OnboardingSignals>({
    knowledgeOpened: false,
    terminalOpened: false,
    factoryToggleCount: 0,
  });
  useLayoutEffect(() => {
    finishBrowserMetric("ui-render-commit", uiRenderStartedAt);
  });
  useEffect(() => installBrowserPerformanceDiagnostics(), []);
  useEffect(() => {
    try {
      setPreferences(loadGamePreferences(window.localStorage));
    } catch {
      setPreferences(DEFAULT_GAME_PREFERENCES);
    }
  }, []);
  useEffect(
    () => session.subscribe(() => setSnapshot(session.snapshot())),
    [session],
  );
  useEffect(() => {
    let cancelled = false;
    void loadRuntimePack(window.localStorage)
      .then((pack) => {
        if (cancelled || !pack) return;
        // Source selection always creates a new world, before Phaser mounts.
        session.usePack(pack);
        setRuntimeContentLocale(pack.bundle.locale, pack.bundle.content);
        setActivePack(pack);
      })
      .catch((error: unknown) => {
        if (!cancelled) setNotice({ ok: false, message:
          "Stored content pack rejected; built-in content remains active. " + String(error) });
      })
      .finally(() => { if (!cancelled) setPackReady(true); });
    return () => { cancelled = true; };
  }, [session]);
  useEffect(() => {
    const hide = () => session.suspend();
    document.addEventListener("visibilitychange", hide);
    const timer = setInterval(
      () => session.advance(performance.now(), document.hidden || paused),
      100,
    );
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [session, paused]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(
    () => () => {
      cancelGroupHold.current?.();
      keyboardGroupHold.current?.cancel();
    },
    [],
  );
  useEffect(() => setOpenToolGroup(null), [panel]);
  useEffect(() => {
    if (mode.dismantleReview) dismantleDialog.current?.focus();
  }, [mode.dismantleReview]);
  // Proclamations: announce what became true during play; never on load or a slot change.
  const proclaimKey = (session.activeSlotId() ?? "") + "|" + (activePack?.fingerprint ?? "");
  const proclaimBase = useRef<{ key: string; snap: PlayerSnapshot } | null>(null);
  const [proclaims, setProclaims] = useState<Proclamation[]>([]);
  // Readable history of this expedition's bulletins (presentation only, not saved).
  const [bulletins, setBulletins] = useState<Proclamation[]>([]);
  const announce = (fresh: Proclamation[]) => {
    fresh.forEach(notifyProclamation);
    setProclaims((queue) => enqueueProclamations(queue, fresh));
    setBulletins((log) => [...log, ...fresh].slice(-30));
  };
  useEffect(() => {
    const base = proclaimBase.current;
    if (base && base.key === proclaimKey) {
      const fresh = proclamationsBetween(base.snap, snapshot);
      if (fresh.length) announce(fresh);
    } else {
      setProclaims([]);
      setBulletins([]);
    }
    proclaimBase.current = { key: proclaimKey, snap: snapshot };
  }, [snapshot, proclaimKey]);
  // The appointment is announced once per expedition, on its very first moment in the world.
  useEffect(() => {
    const slot = session.activeSlotId();
    if (screen !== "game" || !slot) return;
    if (snapshot.tick > 0 || snapshot.machines.length || snapshot.factories.length) return;
    const flag = "uy.dispatch.appointment." + slot;
    try {
      if (window.localStorage.getItem(flag)) return;
      window.localStorage.setItem(flag, "1");
    } catch {
      return;
    }
    announce([
      { id: "dispatch:appointment", kind: "announcement", weight: "major", illustration: "bulletin" },
    ]);
  }, [screen, proclaimKey]);
  const currentProclamation = proclaims[0] ?? null;
  const dismissProclamation = () => setProclaims((queue) => queue.slice(1));
  // A real incident keeps its recovery controls reachable: no modal over it, only a banner.
  const incidentActive =
    snapshot.machines.some((machine) => machine.incident) ||
    snapshot.pumps.some((pump) => pump.incident);
  const proclaimAsBanner = currentProclamation?.weight === "minor" || incidentActive;
  useEffect(() => {
    if (!currentProclamation || !proclaimAsBanner) return;
    const timer = window.setTimeout(dismissProclamation, 9000);
    return () => window.clearTimeout(timer);
  }, [currentProclamation?.id, proclaimAsBanner]);
  const unlockFor = (tool: Tool) =>
    snapshot.definitions.find((definition) => definition.id === tool)?.unlock;
  const toolLocked = (tool: Tool) => unlockFor(tool)?.unlocked === false;
  // Directorate permits (D-050): tools not yet authorized are left out of the palette.
  const unauthorized = new Set(snapshot.unauthorizedTools);
  const toolHidden = (tool: Tool) => unauthorized.has(tool);
  const setTool = (tool: Tool) => {
    if (toolHidden(tool)) return;
    const unlock = unlockFor(tool);
    if (unlock && !unlock.unlocked) {
      setNotice({ ok: false, message: t(unlock.hintKey) });
      return;
    }
    const keepSelection = tool === "demolish" && mode.selected !== null;
    setMode((m) => ({
      ...m,
      tool,
      dismantleMode: tool === "demolish" ? "single" : m.dismantleMode,
      selected: keepSelection ? m.selected : null,
      touchAreaArmed: false,
      dismantleReview: null,
    }));
    setPanel(keepSelection ? "selection" : null);
  };
  const sample = (id: string | null) => {
    const picked = sampleBuildTool(session.snapshot(), id);
    if (!picked) {
      setNotice({ ok: false, message: t("ui.build.sample.unavailable") });
      return;
    }
    const unlock = unlockFor(picked.tool);
    if (unlock && !unlock.unlocked) {
      setNotice({ ok: false, message: t(unlock.hintKey) });
      return;
    }
    setTool(picked.tool);
    setMode((m) => ({
      ...m,
      ...(picked.direction === undefined ? {} : { direction: picked.direction }),
      ...(picked.containmentProfileId === undefined
        ? {} : { containmentProfileId: picked.containmentProfileId }),
    }));
    setNotice({ ok: true, message: t("ui.build.sample.selected") });
  };
  const select = (id: string | null) => {
    if (id === "terminal")
      setOnboarding((state) => ({ ...state, terminalOpened: true }));
    setMode((m) => ({ ...m, selected: id }));
    setPanel(id === "terminal" ? "terminal" : id ? "selection" : null);
  };
  const toggleFactory = (id: string) => {
    setOnboarding((state) => ({
      ...state,
      factoryToggleCount: Math.min(2, state.factoryToggleCount + 1),
    }));
    setMode((mode) => toggleFactoryOpen(mode, id));
  };
  const act = (cmd: GameCommand) => {
    const result = session.command(cmd);
    setNotice(
      result.messageKey ? { ...result, message: t(result.messageKey) } : result,
    );
    if (result.ok && cmd.type === "placeFactory" && result.id)
      setMode((m) => ({
        ...m,
        openFactories: [...m.openFactories, result.id!],
      }));
    if (result.ok && cmd.type === "dismantle" && cmd.id === mode.selected) {
      setMode((m) => ({ ...m, selected: null }));
      setPanel(null);
    }
    return result;
  };
  const openAreaReview = (request: DismantleSelectionRequest) => {
    const current = session.snapshot();
    const review = previewDismantleArea(current, request, (command) =>
      session.preview(command),
    );
    setMode((m) => ({ ...m, touchAreaArmed: false, dismantleReview: review }));
  };
  const cancelAreaReview = () =>
    setMode((m) => ({ ...m, dismantleReview: null }));
  const disarmTouchArea = () =>
    setMode((m) => ({ ...m, touchAreaArmed: false }));
  const selectedBounds = mode.selected
    ? dismantleEntityGeometry(snapshot, mode.selected)?.footprint
    : null;
  const reviewKeyboardArea = () => {
    const anchorId = mode.selected;
    const classified = anchorId ? classifyDismantleEntity(session.snapshot(), anchorId) : null;
    const anchor = classified?.kind === "player-built" ? classified.entity : null;
    openAreaReview({
      mode: mode.dismantleMode,
      from: { x: keyboardBounds.fromX, y: keyboardBounds.fromY },
      to: { x: keyboardBounds.toX, y: keyboardBounds.toY },
      openFactoryIds: [...mode.openFactories],
      ...(mode.dismantleMode === "area-all"
        ? {}
        : {
            anchorId,
            ...(anchor ? { anchorExactType: anchor.exactType, anchorFamily: anchor.family } : {}),
          }),
    });
  };
  const chooseDismantleMode = (dismantleMode: DismantleSelectionMode) =>
    setMode((m) => ({
      ...m,
      dismantleMode,
      touchAreaArmed: false,
      dismantleReview: null,
    }));
  const confirmAreaReview = () => {
    const shown = mode.dismantleReview;
    if (!shown?.canConfirm) return;
    const current = previewDismantleArea(session.snapshot(), shown.request, (command) =>
      session.preview(command),
    );
    if (!sameDismantleAreaReview(shown, current)) {
      setMode((m) => ({ ...m, touchAreaArmed: false, dismantleReview: current }));
      setNotice({ ok: false, message: t("ui.dismantle.review.changed") });
      return;
    }
    const result = session.command({ type: "dismantleMany", ids: current.candidateIds });
    const removed = result.batch?.removed ?? [];
    setMode((m) => ({
      ...m,
      touchAreaArmed: false,
      dismantleReview: null,
      ...(m.selected && removed.includes(m.selected) ? { selected: null } : {}),
    }));
    if (mode.selected && removed.includes(mode.selected)) setPanel(null);
    const blockedCount = result.batch?.blocked.length ?? 0;
    const ignoredCount = result.batch?.ignored.length ?? 0;
    setNotice({
      ...result,
      message: result.ok
        ? t("ui.dismantle.result", {
            removed: removed.length,
            blocked: blockedCount,
            ignored: ignoredCount,
            plates: result.batch?.netBuildStockDelta ?? 0,
          })
        : result.message,
    });
  };
  const importPack = async (file: File | undefined) => {
    if (!file) return;
    setPendingPack(null);
    try {
      if (file.size > MAX_RUNTIME_PACK_BYTES)
        throw new Error("Pack exceeds 2 MiB limit");
      const pack = await parseRuntimePack(await file.text());
      setPendingPack(pack);
      setNotice({ ok: true, message: "Pack validated: " + pack.fingerprint.slice(0, 12) + ". Start a new test expedition to use it." });
    } catch (error) {
      setNotice({ ok: false, message: "Content pack rejected: " + String(error) });
    }
  };
  const choosePack = (pack: RuntimePack | null) => {
    if (screen === "game") {
      setNotice({
        ok: false,
        message: "Content packs can only be changed from the Main Menu. Return there first; this expedition remains unchanged.",
      });
      return;
    }
    try {
      // An explicit, named new expedition is the only point where content changes.
      session.usePack(pack);
      setRuntimeContentLocale(pack?.bundle.locale ?? null, pack?.bundle.content);
      setActivePack(pack);
      setPendingPack(null);
      setMode(DEFAULT_MODE);
      setPanel(null);
      setGuide(true);
      setHomeToken((n) => n + 1);
      try {
        if (pack) saveRuntimePack(window.localStorage, pack);
        else clearRuntimePack(window.localStorage);
      } catch {
        setNotice({ ok: false, message: "Expedition started, but selected content could not be remembered for a reload. Export your work and avoid saving until storage is available." });
      }
    } catch (error) {
      setNotice({ ok: false, message: "Could not start expedition: " + String(error) });
    }
  };

  const chooseSite = async (id: string) => {
    const choice = siteChoices().find((entry) => entry.id === id);
    if (!choice) return;
    if (!choice.bundle) {
      choosePack(null);
      return;
    }
    try {
      // A site is a built-in content bundle, validated and fingerprinted like any pack.
      choosePack(await parseRuntimePack(JSON.stringify(choice.bundle)));
    } catch (error) {
      setNotice({ ok: false, message: "Site could not be opened: " + String(error) });
    }
  };

  const refreshArchives = () => {
    try {
      const listing = session.list(window.localStorage);
      const loadable = session.loadableSlotIds(window.localStorage);
      setArchiveView(listing);
      setLoadableSlotIds(loadable);
      setResumeSlotId(listing.slots.find((slot) => loadable.includes(slot.id))?.id ?? null);
      setArchiveError(null);
    } catch (error) {
      setArchiveView(null);
      setLoadableSlotIds([]);
      setResumeSlotId(null);
      setArchiveError(String(error));
    }
  };
  useEffect(() => {
    if (!packReady || (screen !== "menu" && panel !== "menu")) return;
    try {
      const listing = session.list(window.localStorage);
      const loadable = session.loadableSlotIds(window.localStorage);
      setArchiveView(listing);
      setLoadableSlotIds(loadable);
      setResumeSlotId(listing.slots.find((slot) => loadable.includes(slot.id))?.id ?? null);
      setArchiveError(null);
    } catch (error) {
      setArchiveView(null);
      setLoadableSlotIds([]);
      setResumeSlotId(null);
      setArchiveError(String(error));
    }
  }, [packReady, screen, panel, session, activePack]);
  const archiveAction = (result: CommandResult, switched = false, newWorld = false) => {
    setNotice(result);
    refreshArchives();
    if (result.ok && switched) {
      setMode(DEFAULT_MODE);
      setPanel(null);
      // Resuming a saved site must not revive a previously dismissed brief
      // or unexpectedly reposition the player's camera.
      if (newWorld) {
        setGuide(true);
        setHomeToken((n) => n + 1);
      }
    }
  };
  const enterGame = (result: CommandResult, newWorld = false) => {
    setNotice(result);
    refreshArchives();
    if (result.ok) {
      setScreen("game");
      setPaused(false);
      setPanel(null);
      setMode(DEFAULT_MODE);
      setReturnPrompt(false);
      setGuide(newWorld);
      if (newWorld) setHomeToken((n) => n + 1);
    }
    return result;
  };
  const startNewFromMenu = (name: string) => {
    try {
      return enterGame(session.createSlot(window.localStorage, name), true);
    } catch (error) {
      return { ok: false, message: "New expedition not created. " + String(error) };
    }
  };
  const resumeFromMenu = () => {
    if (!resumeSlotId)
      return { ok: false, message: "No valid compatible expedition is available." };
    try {
      return enterGame(session.loadSlot(window.localStorage, resumeSlotId), false);
    } catch (error) {
      return { ok: false, message: "Expedition not loaded. " + String(error) };
    }
  };
  const loadFromMenu = (slotId: string) => {
    try {
      return enterGame(session.loadSlot(window.localStorage, slotId), false);
    } catch (error) {
      return { ok: false, message: "Expedition not loaded. " + String(error) };
    }
  };
  const importLegacyFromMenu = (key: string, name: string) => {
    try {
      return enterGame(session.importLegacy(window.localStorage, key, name), false);
    } catch (error) {
      return { ok: false, message: "Legacy import failed. " + String(error) };
    }
  };
  const requestMainMenu = () => {
    if (session.hasUnsavedChanges()) {
      setReturnPrompt(true);
      return;
    }
    setScreen("menu");
    setPaused(true);
    setPanel(null);
    setExpandedSheet(null);
    refreshArchives();
  };
  const saveAndReturnToMenu = () => {
    try {
      const result = session.save(window.localStorage);
      setNotice(result);
      if (result.ok) {
        setReturnPrompt(false);
        setScreen("menu");
        setPaused(true);
        setPanel(null);
        setExpandedSheet(null);
        refreshArchives();
      }
    } catch (error) {
      setNotice({ ok: false, message: "Save failed. " + String(error) });
    }
  };
  const discardAndReturnToMenu = () => {
    try {
      const result = session.restore(window.localStorage);
      setNotice(result);
      if (result.ok) {
        setReturnPrompt(false);
        setScreen("menu");
        setPaused(true);
        setPanel(null);
        setExpandedSheet(null);
        refreshArchives();
      }
    } catch (error) {
      setNotice({ ok: false, message: "Could not restore the last saved expedition. " + String(error) });
    }
  };
  const commitPreferences = (next: GamePreferences) => {
    const normalized = normalizeGamePreferences(next);
    setPreferences(normalized);
    let saved: boolean;
    try {
      saved = saveGamePreferences(window.localStorage, normalized);
    } catch {
      saved = false;
    }
    if (!saved) {
      setNotice({
        ok: false,
        message:
          "Game Configuration changed for this session, but browser storage is unavailable.",
      });
    }
  };
  const setPromoteLastUsed = (enabled: boolean) => {
    commitPreferences({
      ...preferences,
      buildPalette: {
        ...preferences.buildPalette,
        promoteLastUsed: enabled,
      },
    });
  };
  const updateCamera = (change: Partial<GamePreferences["camera"]>) => {
    commitPreferences({
      ...preferences,
      camera: { ...preferences.camera, ...change },
    });
  };
  const resetPreferences = () =>
    commitPreferences(normalizeGamePreferences(DEFAULT_GAME_PREFERENCES));
  const machine = snapshot.machines.find((m) => m.id === mode.selected),
    factory = snapshot.factories.find((f) => f.id === mode.selected),
    belt = snapshot.belts.find((b) => b.id === mode.selected),
    pressureLine = snapshot.pressureLines.find((p) => p.id === mode.selected),
    pressureVessel = snapshot.pressureVessels.find(
      (p) => p.id === mode.selected,
    ),
    compressor = snapshot.compressors.find((p) => p.id === mode.selected),
    pipe = snapshot.pipes.find((p) => p.id === mode.selected),
    tank = snapshot.tanks.find((p) => p.id === mode.selected),
    pump = snapshot.pumps.find((p) => p.id === mode.selected),
    elevatedSolid = snapshot.elevatedSolids.find(
      (route) => route.id === mode.selected,
    ),
    undergroundSolid = snapshot.undergroundSolids.find(
      (route) => route.id === mode.selected,
    ),
    undergroundLiquid = snapshot.undergroundLiquids.find(
      (route) => route.id === mode.selected,
    ),
    storage = snapshot.storages.find((t) => t.id === mode.selected),
    portFactory = snapshot.factories.find((f) =>
      f.ports.some((p) => p.id === mode.selected),
    ),
    deposit = snapshot.deposits.find((d) => d.id === mode.selected);
  const selectedDefinition = machine
    ? snapshot.definitions.find((d) => d.id === machine.definitionId)
    : undefined;
  const incidentAdvice = machine
    ? incidentRecoveryAdvice(snapshot, machine)
    : null;
  const selectedFuelClass = machine?.fuelClassId
    ? snapshot.fuelClasses.find((entry) => entry.id === machine.fuelClassId)
    : undefined;
  const selectedCapabilities = pressureLine
    ? snapshot.gasLogistics!.line.containmentCapabilities
    : pressureVessel
      ? snapshot.gasLogistics!.vessel.containmentCapabilities
      : compressor
        ? snapshot.gasLogistics!.compressor.containmentCapabilities
        : storage
          ? snapshot.storageDefinitions.find(
              (d) => d.id === storage.definitionId,
            )!.containmentCapabilities
          : undergroundLiquid
            ? [
                ...new Set([
                  ...snapshot.liquidLogistics!.pipe.containmentCapabilities,
                  ...snapshot.liquidLogistics!.containmentProfiles.find(
                    (profile) =>
                      profile.id === undergroundLiquid.containmentProfileId,
                  )!.capabilities,
                ]),
              ]
            : elevatedSolid || undergroundSolid || belt
              ? snapshot.map.beltContainment
              : undefined;
  const capabilityNames = (ids: string[]) =>
    ids
      .map((id) =>
        t(snapshot.containmentCapabilities.find((c) => c.id === id)!.nameKey),
      )
      .join(", ") || t("ui.containment.none");
  const materialName = (id: string) => {
    const key = snapshot.materials.find((m) => m.id === id)?.nameKey;
    return key ? t(key) : "Unidentified material";
  };
  const exchangeFor = (id: string) =>
    snapshot.exchange.find((listing) => listing.materialId === id);
  const terminalQuantity = (id: string) => {
    const material = snapshot.materials.find((entry) => entry.id === id);
    if (!material) return 0;
    if (material.handlingState === "solid") return snapshot.staging[id] ?? 0;
    return snapshot.terminalModules.reduce(
      (sum, dock) =>
        sum + (dock.contents.materialId === id ? dock.contents.quantity : 0),
      0,
    );
  };
  const shipmentSelected = Object.values(snapshot.shipmentManifest).reduce(
    (sum, units) => sum + units,
    0,
  );
  const factoryPresentation = factory
      ? factoryContractPresentation(factory, materialName)
      : null,
    factoryOpen = factory ? mode.openFactories.includes(factory.id) : false;
  // Machine-tool labels resolve from content definitions so a catalog rename
  // updates the toolbar and inspector together. Generic tools stay English.
  const toolName = (tool: Tool) => {
    if (["pressure-line", "pressure-vessel", "compressor"].includes(tool))
      return t("ui.gas." + tool + ".name");
    if (["pipe", "tank", "pump"].includes(tool))
      return t("ui.liquid." + tool + ".name");
    const key =
      snapshot.definitions.find((d) => d.id === tool)?.nameKey ??
      snapshot.storageDefinitions.find((d) => d.id === tool)?.nameKey;
    return key ? t(key) : (genericNames[tool] ?? tool);
  };
  const withFuelRequirement = (
    tool: Tool,
    description: string | undefined,
  ) => {
    const definition = snapshot.definitions.find((entry) => entry.id === tool);
    const fuelClass = definition?.fuelClassId
      ? snapshot.fuelClasses.find((entry) => entry.id === definition.fuelClassId)
      : undefined;
    return fuelClass
      ? (description ?? "") +
          " Operating fuel: " +
          t(fuelClass.nameKey) +
          " · " +
          definition!.fuel +
          " unit" +
          (definition!.fuel === 1 ? "" : "s") +
          " per batch."
      : description;
  };
  // Furnace descriptions name their operation, which is content data.
  const toolDescription = (tool: Tool) => {
    if (
      [
        "pressure-line",
        "pressure-vessel",
        "compressor",
        "vaporizer",
        "gas-collector",
        "atmospheric-intake",
      ].includes(tool)
    )
      return t("ui.gas." + tool + ".description");
    if (["pipe", "tank", "pump", "liquefier", "precipitator"].includes(tool))
      return t("ui.liquid." + tool + ".description");
    if (tool === "sinterer")
      return withFuelRequirement(tool, t("ui.machine.sinterer.description"));
    const unlock = unlockFor(tool);
    if (unlock && !unlock.unlocked)
      return "Locked · Requires " + t(unlock.hintKey) + ".";
    const storageDefinition = snapshot.storageDefinitions.find((d) => d.id === tool);
    if (storageDefinition)
      return t("ui.machine.incident.storage-description", {
        capacity: storageDefinition.capacity,
        capabilities: capabilityNames(storageDefinition.containmentCapabilities),
      });
    if (
      tool !== "furnace" &&
      tool !== "sealed-furnace" &&
      tool !== "oversealed-furnace" &&
      tool !== "relief-furnace"
    )
      return withFuelRequirement(tool, descriptions[tool]);
    const key = snapshot.operations.find((o) => o.id === "heat")?.nameKey;
    const base =
      descriptions[tool] +
      " Operation: " +
      (key ? t(key) : "heat") +
      ". Outcomes require observation.";
    return unlock ? "Unlocked by " + t(unlock.hintKey) + ". " + base : base;
  };
  const buffer = (inv: Inventory) => (
    <div className="inventory">
      {Object.entries(inv).length ? (
        Object.entries(inv).map(([id, n]) => (
          <div key={id}>
            <i
              style={{
                background: snapshot.materials.find((m) => m.id === id)?.color,
              }}
            />
            <span>
              {materialName(id)}
              {snapshot.materials.find((m) => m.id === id)?.requiredContainment
                .length ? (
                <small>
                  {" "}
                  · {t("ui.containment.requires")}:{" "}
                  {capabilityNames(
                    snapshot.materials.find((m) => m.id === id)!
                      .requiredContainment,
                  )}
                </small>
              ) : null}
            </span>
            <b>{n}</b>
          </div>
        ))
      ) : (
        <span className="muted">Empty</span>
      )}
    </div>
  );
  const fresh = snapshot.knowledgeEntries.filter(
    (entry) => !entry.initial,
  ).length;
  const toolCost = (tool: Tool) =>
    tool === "elevated-solid"
      ? snapshot.map.elevatedSolid.deckCostPerCell
      : tool === "underground-solid"
        ? snapshot.map.beltCost
      : tool === "underground-liquid"
        ? (snapshot.liquidLogistics?.pipe.cost ?? 0) +
          (snapshot.liquidLogistics?.containmentProfiles.find(
            (p) => p.id === mode.containmentProfileId,
          )?.additionalCost.pipe ?? 0)
        : tool === "pressure-line"
      ? snapshot.gasLogistics?.line.cost
      : tool === "pressure-vessel"
        ? snapshot.gasLogistics?.vessel.cost
        : tool === "compressor"
          ? snapshot.gasLogistics?.compressor.cost
          : tool === "pipe" || tool === "tank" || tool === "pump"
            ? (snapshot.liquidLogistics?.[tool as "pipe" | "tank" | "pump"].cost ?? 0) +
              (snapshot.liquidLogistics?.containmentProfiles.find(
                (p) => p.id === mode.containmentProfileId,
              )?.additionalCost[tool as "pipe" | "tank" | "pump"] ?? 0)
            : tool === "factory"
              ? snapshot.map.factoryCellCost
              : tool === "belt"
                ? snapshot.map.beltCost
                : tool === "port"
                  ? snapshot.map.portCost
                  : (snapshot.definitions.find((d) => d.id === tool)?.cost ??
                    snapshot.storageDefinitions.find((d) => d.id === tool)
                      ?.cost);
  // New imported machines are content, not a fixed compile-time toolbar list.
  // Keep original group shortcuts stable and expose extensions in Processing.
  const packMachineTools = snapshot.definitions
    .filter((definition) => !TOOL_GROUPS.some((group) => group.tools.includes(definition.id)))
    .map((definition) => definition.id);
  const packStorageTools = additionalStorageTools(snapshot);
  const groupFor = (id: ToolGroupId) =>
    TOOL_GROUPS.find((group) => group.id === id)!;
  const groupPrimary = (id: ToolGroupId) => {
    const primary = effectiveBuildGroupPrimary(
      id,
      preferences.buildPalette.promoteLastUsed,
      preferences.buildPalette.lastUsedByGroup,
      (tool) => !toolLocked(tool) && !toolHidden(tool),
    );
    return toolHidden(primary)
      ? (groupFor(id).tools.find((tool) => !toolHidden(tool)) ?? primary)
      : primary;
  };
  const rememberGroupSelection = (tool: Tool) => {
    const group = toolGroupFor(tool);
    if (
      !group ||
      preferences.buildPalette.lastUsedByGroup[group.id] === tool
    )
      return;
    commitPreferences({
      ...preferences,
      buildPalette: {
        ...preferences.buildPalette,
        lastUsedByGroup: rememberBuildGroupTool(
          preferences.buildPalette.lastUsedByGroup,
          tool,
        ),
      },
    });
  };
  const startGroupPress = (id: ToolGroupId) => {
    cancelGroupHold.current?.();
    suppressGroupClick.current = null;
    cancelGroupHold.current = armBuildGroupHold(id, (groupId) => {
      suppressGroupClick.current = groupId;
      setOpenToolGroup(groupId);
    });
  };
  const cancelGroupPress = () => {
    cancelGroupHold.current?.();
    cancelGroupHold.current = null;
  };
  const activateGroupPrimary = (id: ToolGroupId) => {
    if (suppressGroupClick.current === id) {
      suppressGroupClick.current = null;
      return;
    }
    setOpenToolGroup(null);
    setTool(groupPrimary(id));
  };
  const chooseGroupTool = (tool: Tool) => {
    const locked = toolLocked(tool);
    setTool(tool);
    if (!locked) {
      rememberGroupSelection(tool);
      setOpenToolGroup(null);
    }
  };
  buildKeyboardContext.current = {
    openToolGroup,
    setTool,
    chooseGroupTool,
    groupPrimary,
  };
  useEffect(() => {
    const editingInput = () => {
      const element = document.activeElement;
      return (
        element instanceof HTMLElement &&
        (element.matches("input,textarea,select") || element.isContentEditable)
      );
    };
    const ownEvent = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (editingInput()) return;
      const shortcut = shortcutKey(event);

      const context = buildKeyboardContext.current;
      if (!context) return;

      if (context.openToolGroup && shortcut === "escape") {
        ownEvent(event);
        if (!event.repeat) setOpenToolGroup(null);
        return;
      }

      const resolution = resolveBuildShortcut(shortcut, context.openToolGroup);
      if (!resolution) return;

      ownEvent(event);
      if (event.repeat) return;

      if (resolution.kind === "context-tool") {
        context.chooseGroupTool(resolution.tool);
        return;
      }
      if (resolution.kind === "suppressed") return;
      if (resolution.kind === "standalone-tool") {
        setOpenToolGroup(null);
        context.setTool(resolution.tool);
        return;
      }

      if (keyboardGroupHold.current) return;
      const pending = {
        groupId: resolution.groupId,
        shortcut,
        held: false,
        cancel: () => {},
      };
      pending.cancel = armBuildGroupHold(resolution.groupId, (groupId) => {
        pending.held = true;
        setOpenToolGroup(groupId);
      });
      keyboardGroupHold.current = pending;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const pending = keyboardGroupHold.current;
      if (!pending || shortcutKey(event) !== pending.shortcut) return;

      ownEvent(event);
      pending.cancel();
      keyboardGroupHold.current = null;
      if (!pending.held) {
        setOpenToolGroup(null);
        const context = buildKeyboardContext.current;
        if (context) context.setTool(context.groupPrimary(pending.groupId));
      }
    };
    const onBlur = () => {
      keyboardGroupHold.current?.cancel();
      keyboardGroupHold.current = null;
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const toolGlyph = (tool: Tool) =>
    tool === "sealed-furnace" ||
    tool === "oversealed-furnace" ||
    tool === "relief-furnace"
      ? "furnace"
      : tool === "deep-extractor"
        ? "extractor"
        : tool === "atmospheric-intake"
          ? "compressor"
          : tool === "sinterer"
            ? "furnace"
            : snapshot.storageDefinitions.some((d) => d.id === tool)
              ? "depot"
              : tool;
  const toolTile = (tool: Tool, shortcut: string | null) => (
    <>
      <div className="build-bar-top-row" aria-hidden="true">
        <i className="uy-key-led" />
        {shortcut && <small>{shortcut}</small>}
      </div>
      <Glyph type={toolGlyph(tool)} size={23} />
      <span className="build-tool-label">{toolName(tool)}</span>
      {toolLocked(tool) ? (
        <em>{t("ui.tool.locked")}</em>
      ) : toolCost(tool) ? (
        <em>
          {toolCost(tool)}
          {tool === "factory" ||
          tool === "underground-solid" ||
          tool === "underground-liquid"
            ? "/cell"
            : tool === "elevated-solid"
              ? "/deck"
              : ""}
        </em>
      ) : (
        <em>—</em>
      )}
    </>
  );
  const close = () => {
    setPanel(null);
    setMode((m) => ({ ...m, selected: null }));
  };
  const scrollContextTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  const brief = onboardingBeat(snapshot, onboarding),
    notebookSummary = knowledgeOverview(snapshot),
    terminalSummary = terminalOverview(snapshot),
    inspectorSummary = selectionOverview(snapshot, mode.selected);
  const overview = (
    entry:
      | ReturnType<typeof selectionOverview>
      | ReturnType<typeof terminalOverview>,
  ) => (
    <section className={"context-overview tone-" + entry.tone}>
      <small>{entry.eyebrow}</small>
      <strong>{entry.title}</strong>
      <p>{entry.detail}</p>
    </section>
  );
  if (screen === "menu") {
    return (
      <MainMenu
        ready={packReady}
        listing={archiveView}
        archiveError={archiveError}
        loadableSlotIds={loadableSlotIds}
        resumeSlotId={resumeSlotId}
        activeSlotId={session.activeSlotId()}
        activeFingerprint={session.activePackFingerprint()}
        activePack={activePack}
        pendingPack={pendingPack}
        sites={siteChoices().map((choice) => ({
          id: choice.id,
          siteName: choice.siteName,
          planetName: choice.planetName,
          selected: choice.bundle
            ? activePack !== null &&
              JSON.stringify(activePack.bundle) === JSON.stringify(choice.bundle)
            : activePack === null,
        }))}
        onChooseSite={chooseSite}
        preferences={preferences}
        notice={notice}
        onResume={resumeFromMenu}
        onStartNew={startNewFromMenu}
        onLoad={loadFromMenu}
        onRename={(id, name) => {
          try {
            const result = session.renameSlot(window.localStorage, id, name);
            archiveAction(result);
            return result;
          } catch (error) {
            return { ok: false, message: "Rename failed. " + String(error) };
          }
        }}
        onDelete={(id) => {
          try {
            const result = session.deleteSlot(window.localStorage, id);
            archiveAction(result);
            return result;
          } catch (error) {
            return { ok: false, message: "Delete failed. " + String(error) };
          }
        }}
        onImportLegacy={importLegacyFromMenu}
        onRecover={() => {
          try {
            const result = session.recoverArchive(window.localStorage);
            archiveAction(result);
            return result;
          } catch (error) {
            return { ok: false, message: "Archive recovery failed. " + String(error) };
          }
        }}
        onImportPack={(file) => { void importPack(file); }}
        onUsePack={choosePack}
        onPreferencesChange={commitPreferences}
      />
    );
  }
  return (
    <main
      className={
        "game" +
        (panel ? " has-context-panel" : "") +
        (currentProclamation && proclaimAsBanner ? " has-proclamation-banner" : "")
      }
      data-motion-mode={preferences.accessibility.reducedMotion}
    >
      {packReady ? <GameHost
        key={activePack?.fingerprint ?? "built-in"}
        session={session}
        mode={mode}
        paused={paused}
        homeToken={homeToken}
        preferences={preferences}
        actions={{
          select,
          command: act,
          preview: session.preview,
          mode: setTool,
          rotate: () =>
            setMode((m) => ({ ...m, direction: (m.direction + 1) % 4 })),
          toggleFactory,
          reviewArea: openAreaReview,
          cancelAreaReview,
          disarmTouchArea,
          sample,
        }}
      /> : <div className="world-host" role="status">{t("ui.hud.validating-pack")}</div>}
      <header className="hud-top">
        <div className="site-mark">
          <div className="uy-hud-face site-mark-face">
            <span className="site-mark-seal" role="img" aria-label={t("ui.hud.seal")} />
            <div className="site-mark-copy">
              <div className="site-mark-title-row">
                <strong className="uy-engraved-title">UNKNOWN YIELD</strong>
                <span className="site-mark-pulse" aria-hidden="true" />
              </div>
              <small className="uy-engraved-sub">{locationText("hud")}</small>
            </div>
          </div>
          <div className="uy-hud-fasteners" aria-hidden="true"><span /><span /></div>
        </div>
        <div className="resources">
          <div className="uy-hud-face resources-face">
            <div className="uy-resource-item" title={t("ui.hud.stock-tip")}>
              <div className="uy-resource-icon-box" aria-hidden="true">
                <Glyph type="plates" size={15} />
              </div>
              <div className="uy-resource-copy">
                <strong data-testid="plates">{snapshot.stock.plates ?? 0}</strong>
                <span>{t("ui.hud.plates")}</span>
              </div>
            </div>
            <div className="uy-resource-divider" aria-hidden="true" />
            <div
              className={"uy-resource-item" + (snapshot.fuel < 10 ? " low" : "")}
              title={t("ui.hud.fuel-tip")}
            >
              <div className="uy-resource-icon-box uy-resource-icon-box--fuel" aria-hidden="true">
                <Glyph type="fuel" size={15} />
              </div>
              <div className="uy-resource-copy">
                <strong data-testid="fuel">{snapshot.fuel}</strong>
                <span>FUEL</span>
              </div>
            </div>
            <div className="uy-resource-divider" aria-hidden="true" />
            <div className="uy-resource-item" title="Total off-world exports">
              <div className="uy-resource-icon-box uy-resource-icon-box--export" aria-hidden="true">
                <Glyph type="export" size={15} />
              </div>
              <div className="uy-resource-copy">
                <strong className="is-cyan">{snapshot.exported}</strong>
                <span>EXPORTED</span>
              </div>
            </div>
            <div className="uy-resource-divider" aria-hidden="true" />
            <div className="uy-cycle-clock" aria-hidden="true">
              <strong>TICK {snapshot.tick}</strong>
              <span>10HZ</span>
            </div>
          </div>
          <div className="uy-hud-fasteners" aria-hidden="true"><span /><span /></div>
        </div>
        <nav className="hud-actions" aria-label="Game controls">
          <div className="uy-hud-face hud-actions-face">
            <button
              aria-label={t("ui.hud.notebook")}
              aria-pressed={panel === "knowledge"}
              title={t("ui.hud.notebook-tip")}
              onClick={() => {
                setOnboarding((state) => ({ ...state, knowledgeOpened: true }));
                if (panel !== "knowledge") setKnowledgeFilter("all");
                setPanel(panel === "knowledge" ? null : "knowledge");
                setMode((m) => ({ ...m, tool: "select" }));
              }}
            >
              <Glyph type="book" />
              {fresh > 0 && <i>{fresh}</i>}
            </button>
            <button
              aria-label={locationText("terminal")}
              aria-pressed={panel === "terminal"}
              title={locationText("terminal")}
              onClick={() => {
                setOnboarding((state) => ({ ...state, terminalOpened: true }));
                setPanel(panel === "terminal" ? null : "terminal");
                setMode((m) => ({ ...m, tool: "select", selected: "terminal" }));
              }}
            >
              <Glyph type="terminal" />
            </button>
            <button
              aria-label={t("ui.hud.center")}
              title={t("ui.hud.center-tip")}
              onClick={() => setHomeToken((n) => n + 1)}
            >
              <Glyph type="home" />
            </button>
            <button
              aria-label={paused ? "Resume simulation" : "Pause simulation"}
              aria-pressed={paused}
              title={paused ? "Resume" : "Pause"}
              onClick={() => {
                session.suspend();
                setPaused(!paused);
              }}
            >
              <Glyph type={paused ? "play" : "pause"} />
            </button>
            <button
              aria-label={t("ui.hud.config")}
              aria-pressed={panel === "configuration"}
              title={t("ui.hud.config")}
              onClick={() => {
                setPanel(panel === "configuration" ? null : "configuration");
                setMode((m) => ({ ...m, tool: "select", selected: null }));
              }}
            >
              <Glyph type="settings" />
            </button>
            <button
              aria-label={t("ui.hud.menu")}
              aria-pressed={panel === "menu"}
              title={t("ui.hud.menu-tip")}
              onClick={() => setPanel(panel === "menu" ? null : "menu")}
            >
              <Glyph type="menu" />
            </button>
          </div>
          <div className="uy-hud-fasteners" aria-hidden="true"><span /><span /></div>
        </nav>
      </header>
      {guide && (
        <aside
          className={"field-guide beat-" + brief.id}
          data-onboarding-beat={brief.id}
          aria-live="polite"
        >
          <div className="field-guide-head">
            <small>
              {brief.eyebrow}
              {brief.step ? " · " + brief.step + "/" + brief.total : ""}
            </small>
            <button
              aria-label={t("ui.hud.brief-close")}
              onClick={() => setGuide(false)}
            >
              ×
            </button>
          </div>
          <h2>{brief.title}</h2>
          <p className="guide-body">{brief.body}</p>
          <p>{brief.hint}</p>
          {brief.tools.length > 0 && (
            <p className="guide-issued" data-onboarding-tools={brief.tools.join(" ")}>
              <span>{t("ui.onboarding.issued")}</span>{" "}
              {brief.tools.map((tool) => toolName(tool as Tool)).join(" · ")}
            </p>
          )}
        </aside>
      )}
      {!guide && (
        <button
          className="guide-toggle"
          aria-label={t("ui.hud.brief-open")}
          onClick={() => setGuide(true)}
        >
          <Glyph type="help" size={16} />
        </button>
      )}
      {notice && (
        <div role="status" className={"toast " + (notice.ok ? "" : "error")}>
          {notice.ok ? "◇" : "!"} <span>{notice.message}</span>
          <button
            aria-label={t("ui.hud.dismiss")}
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      {currentProclamation && screen === "game" && (() => {
        const text = proclamationText(currentProclamation, {
          t: (key, params) => t(key, params),
          exists: (key) => i18n.exists(key),
          toolName: (tool) => toolName(tool),
        });
        const common = {
          proclamation: currentProclamation,
          text,
          issuer: t("ui.proclamation.issuer"),
          acknowledgeLabel: t("ui.proclamation.acknowledge"),
          onAcknowledge: dismissProclamation,
        };
        return !proclaimAsBanner ? (
          <ProclamationModal
            {...common}
            items={(currentProclamation.tools ?? []).map((tool) => ({ id: tool, label: toolName(tool) }))}
            waiting={proclaims.length - 1}
            waitingLabel={t("ui.proclamation.waiting", { count: String(proclaims.length - 1) })}
          />
        ) : (
          <ProclamationBanner {...common} />
        );
      })()}
      {paused && <div className="paused-label">{t("ui.hud.paused")}</div>}
      {panel && (
        <IndustrialPanelFrame
          as="aside"
          kind={panel === "knowledge" ? "notebook"
            : panel === "terminal" ? "terminal"
            : panel === "selection" ? "inspect"
            : panel === "configuration" ? "configuration" : "expedition"}
          className={"context-panel context-panel--" + panel}
          dataPanelKind={panel}
          bodyClassName="context-body"
          clampLabel={
            panel === "terminal"
              ? "TERMINAL UPLINK · 01"
              : panel === "knowledge"
                ? "NOTEBOOK · EMPIRICAL LOG"
                : panel === "configuration"
                  ? "CONFIG · PREFERENCES"
                  : panel === "menu"
                    ? "EXPEDITION ARCHIVE · 01"
                    : factory
                      ? "INSPECT · FACTORY " + factory.id.slice(1)
                      : "INSPECT · FIELD SHEET"
          }
          headerIcon={
            <Glyph
              type={
                panel === "knowledge"
                  ? "book"
                  : panel === "terminal"
                    ? "terminal"
                    : panel === "configuration"
                      ? "settings"
                      : panel === "menu"
                        ? "menu"
                        : factory
                          ? "factory"
                          : "select"
              }
              size={15}
            />
          }
          paperHeaderLabel={
            panel === "terminal"
              ? "FREIGHT, MANIFEST & DIRECTORATE CONSOLE"
              : panel === "knowledge"
                ? "EMPIRICAL EVIDENCE ARCHIVE · ZERO SPOILERS"
                : undefined
          }
          title={panel === "terminal" ? locationText("terminal").toUpperCase() : t("ui.panel." + panel + ".title")}
          subtitle={panel === "terminal" ? locationText("terminal-subtitle") : t("ui.panel." + panel + ".subtitle")}
          onClose={close}
        >
            {panel === "selection" && overview(inspectorSummary)}
            {panel === "knowledge" && (
              <>
                {overview({
                  tone:
                    notebookSummary.hazards > 0
                      ? "bad"
                      : notebookSummary.open > 0
                        ? "warn"
                        : "calm",
                  eyebrow: t("ui.evidence.status"),
                  title:
                    notebookSummary.open +
                    " open · " +
                    notebookSummary.confirmed +
                    " confirmed · " +
                    notebookSummary.hazards +
                    " hazards",
                  detail:
                    "Filter what you know without exposing the authored recipe graph. Unconfirmed outcomes stay unnamed.",
                })}
                <nav className="context-tabs" aria-label="Notebook filters">
                  {(
                    [
                      ["all", "All"],
                      ["open", "Open"],
                      ["hazards", "Hazards"],
                      ["confirmed", "Confirmed"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      className={knowledgeFilter === id ? "active" : ""}
                      aria-pressed={knowledgeFilter === id}
                      onClick={() => setKnowledgeFilter(id)}
                    >
                      {label}
                    </button>
                  ))}
                </nav>
                <button
                  type="button"
                  className="uy-link-btn"
                  onClick={() => setExpandedSheet("notebook")}
                >
                  Open Binder Spread ↗
                </button>
              </>
            )}
            {panel === "terminal" && (
              <>
                {overview(terminalSummary)}
                <nav className="context-tabs" aria-label="Terminal sections">
                  <button
                    className={activeTerminalTab === "work" ? "active" : ""}
                    onClick={() => {
                      setActiveTerminalTab("work");
                      scrollContextTo("terminal-work");
                    }}
                  >
                    Work
                  </button>
                  <button
                    className={activeTerminalTab === "handling" ? "active" : ""}
                    onClick={() => {
                      setActiveTerminalTab("handling");
                      scrollContextTo("terminal-handling");
                    }}
                  >
                    Handling
                  </button>
                  <button
                    className={activeTerminalTab === "shipment" ? "active" : ""}
                    onClick={() => {
                      setActiveTerminalTab("shipment");
                      scrollContextTo("terminal-shipment");
                    }}
                  >
                    Shipment
                  </button>
                  <button
                    className={activeTerminalTab === "company" ? "active" : ""}
                    onClick={() => {
                      setActiveTerminalTab("company");
                      scrollContextTo("terminal-company");
                    }}
                  >
                    State
                  </button>
                </nav>
                <button
                  type="button"
                  className="uy-link-btn"
                  onClick={() => setExpandedSheet("terminal")}
                >
                  Open Full Terminal ↗
                </button>
              </>
            )}
            {panel === "selection" && (
              <>
                {mode.selected && sampleBuildTool(snapshot, mode.selected) && (
                  <button
                    type="button"
                    className="build-sample-button"
                    data-testid="sample-selected-tool"
                    onClick={() => sample(mode.selected)}
                    aria-label={t("ui.build.sample.selected-label")}
                    title={t("ui.build.sample.hint")}
                  >
                    {t("ui.build.sample.button")}
                  </button>
                )}
                {selectedDefinition && (
                  <>
                    <p>
                      {t("ui.containment.input")}:{" "}
                      {capabilityNames(selectedDefinition.inputContainment)}
                    </p>
                    <p>
                      {t("ui.containment.output")}:{" "}
                      {capabilityNames(selectedDefinition.outputContainment)}
                    </p>
                  </>
                )}
                {selectedCapabilities && (
                  <p>
                    {t("ui.containment.capabilities")}:{" "}
                    {capabilityNames(selectedCapabilities)}
                  </p>
                )}
                {!(pipe || tank || pump) &&
                  mode.selected &&
                  snapshot.transportDiagnostics[mode.selected] && (
                    <p>
                      {t(
                        "ui.containment.reason." +
                          snapshot.transportDiagnostics[mode.selected].reason,
                      )}
                      {snapshot.transportDiagnostics[mode.selected]
                        .missingContainment?.length
                        ? capabilityNames(
                            snapshot.transportDiagnostics[mode.selected]
                              .missingContainment!,
                          )
                        : null}
                    </p>
                  )}
                {elevatedSolid && (
                  <>
                    <h2>Elevated gantry</h2>
                    <p>
                      {elevatedSolid.entry.x},{elevatedSolid.entry.y} →{" "}
                      {elevatedSolid.exit.x},{elevatedSolid.exit.y}
                    </p>
                    <p>
                      Supports every ≤ {snapshot.map.elevatedSolid.maxSupportSpan} cells
                      · support cost {snapshot.map.elevatedSolid.supportCost}
                    </p>
                    <p>
                      {elevatedSolid.cargo
                        ? materialName(elevatedSolid.cargo.materialId) +
                          " · " +
                          elevatedSolid.cargo.remainingSteps +
                          " raised steps remaining"
                        : "Empty"}
                    </p>
                  </>
                )}
                {undergroundSolid && (
                  <>
                    <h2>Underground belt</h2>
                    <p>
                      {undergroundSolid.entry.x},{undergroundSolid.entry.y} →{" "}
                      {undergroundSolid.exit.x},{undergroundSolid.exit.y}
                    </p>
                    <p>
                      {undergroundSolid.cargo
                        ? materialName(undergroundSolid.cargo.materialId) +
                          " · " +
                          undergroundSolid.cargo.remainingSteps +
                          " buried steps remaining"
                        : "Empty"}
                    </p>
                  </>
                )}
                {undergroundLiquid && (
                  <>
                    <h2>Underground pipe</h2>
                    <p>
                      {undergroundLiquid.entry.x},{undergroundLiquid.entry.y} →{" "}
                      {undergroundLiquid.exit.x},{undergroundLiquid.exit.y}
                    </p>
                    <p>
                      {t("ui.containment.profile")}:{" "}
                      {t(
                        snapshot.liquidLogistics!.containmentProfiles.find(
                          (profile) =>
                            profile.id ===
                            undergroundLiquid.containmentProfileId,
                        )!.nameKey,
                      )}
                    </p>
                    <p>
                      {undergroundLiquid.materialId
                        ? materialName(undergroundLiquid.materialId) +
                          " · " +
                          undergroundLiquid.quantity +
                          " · " +
                          undergroundLiquid.remainingSteps +
                          " buried steps remaining"
                        : "Empty"}
                    </p>
                  </>
                )}
                {(pipe || tank || pump) && (
                  <>
                    <h2>
                      {t(
                        "ui.liquid." +
                          (pipe ? "pipe" : tank ? "tank" : "pump") +
                          ".name",
                      )}
                    </h2>
                    <label>
                      {t("ui.containment.profile")}
                      <select
                        aria-label={t("ui.containment.profile")}
                        value={(pipe ?? tank ?? pump)!.containmentProfileId}
                        disabled={
                          !!(
                            pipe?.quantity ||
                            tank?.quantity ||
                            pump?.enabled ||
                            pump?.incident?.quantity
                          )
                        }
                        onChange={(e) =>
                          act({
                            type: "setLiquidContainmentProfile",
                            id: (pipe ?? tank ?? pump)!.id,
                            containmentProfileId: e.target.value,
                          })
                        }
                      >
                        {snapshot.liquidLogistics!.containmentProfiles.map(
                          (p) => (
                            <option key={p.id} value={p.id}>
                              {t(p.nameKey)} ·{" "}
                              {t("ui.containment.cost", {
                                count:
                                  snapshot.liquidLogistics![
                                    pipe ? "pipe" : tank ? "tank" : "pump"
                                  ].cost +
                                  p.additionalCost[
                                    pipe ? "pipe" : tank ? "tank" : "pump"
                                  ],
                              })}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    <p>
                      {t("ui.containment.capabilities")}:{" "}
                      {capabilityNames([
                        ...new Set([
                          ...snapshot.liquidLogistics![
                            pipe ? "pipe" : tank ? "tank" : "pump"
                          ].containmentCapabilities,
                          ...snapshot.liquidLogistics!.containmentProfiles.find(
                            (p) =>
                              p.id ===
                              (pipe ?? tank ?? pump)!.containmentProfileId,
                          )!.capabilities,
                        ]),
                      ])}
                    </p>
                    {snapshot.transportDiagnostics[
                      (pipe ?? tank ?? pump)!.id
                    ] && (
                      <p>
                        {t(
                          "ui.containment.reason." +
                            snapshot.transportDiagnostics[
                              (pipe ?? tank ?? pump)!.id
                            ].reason,
                        )}
                        {snapshot.transportDiagnostics[
                          (pipe ?? tank ?? pump)!.id
                        ].missingContainment
                          ?.map((id) =>
                            t(
                              snapshot.containmentCapabilities.find(
                                (c) => c.id === id,
                              )!.nameKey,
                            ),
                          )
                          .join(", ")}
                      </p>
                    )}
                    {(pipe ?? tank)?.materialId &&
                      snapshot.materials.some(
                        (m) => m.id === (pipe ?? tank)!.materialId,
                      ) && (
                        <p>
                          {t("ui.containment.requires")}:{" "}
                          {capabilityNames(
                            snapshot.materials.find(
                              (m) => m.id === (pipe ?? tank)!.materialId,
                            )?.requiredContainment ?? [],
                          )}
                        </p>
                      )}
                    {(pipe || tank) && (
                      <p>
                        {(pipe ?? tank)!.materialId
                          ? materialName((pipe ?? tank)!.materialId!)
                          : t("ui.liquid.empty")}{" "}
                        · {(pipe ?? tank)!.quantity} /{" "}
                        {tank?.capacity ??
                          snapshot.liquidLogistics!.pipe.capacity}
                      </p>
                    )}
                    {pump && (
                      <>
                        <p>{t("ui.liquid.status." + pump.status)}</p>
                        {pump.incident && (
                          <>
                            <p>
                              {t(
                                snapshot.liquidLogistics!.pump
                                  .containmentFailure!.descriptionKey,
                              )}
                            </p>
                            <p>
                              {pump.incident.materialId
                                ? materialName(pump.incident.materialId)
                                : t("ui.recovery.unidentified")}{" "}
                              · {pump.incident.quantity} /{" "}
                              {
                                snapshot.liquidLogistics!.pump
                                  .containmentFailure!.trappedCapacity
                              }
                            </p>
                            {pump.recoveryDiagnostic && (
                              <p>
                                {t(
                                  "ui.containment.reason." +
                                    pump.recoveryDiagnostic.reason,
                                )}
                                {pump.recoveryDiagnostic.missingContainment
                                  ? capabilityNames(
                                      pump.recoveryDiagnostic
                                        .missingContainment,
                                    )
                                  : null}
                              </p>
                            )}
                            <button
                              onClick={() =>
                                act({
                                  type: "setPumpRecoveryDrain",
                                  id: pump.id,
                                  enabled: !pump.incident!.drainEnabled,
                                })
                              }
                            >
                              {t(
                                pump.incident.drainEnabled
                                  ? "ui.recovery.stop-drain"
                                  : "ui.recovery.start-drain",
                              )}
                            </button>
                            <button
                              disabled={!pump.canRepair}
                              onClick={() =>
                                act({ type: "repairPump", id: pump.id })
                              }
                            >
                              {t("ui.recovery.repair")}
                            </button>
                          </>
                        )}
                        <button
                          disabled={!!pump.incident}
                          onClick={() =>
                            act({
                              type: "setPumpEnabled",
                              id: pump.id,
                              enabled: !pump.enabled,
                            })
                          }
                        >
                          {t(
                            pump.enabled
                              ? "ui.liquid.disable"
                              : "ui.liquid.enable",
                          )}
                        </button>
                      </>
                    )}
                    {pipe && (
                      <>
                        <p>
                          {t("ui.liquid.inlet")}:{" "}
                          {t(
                            "ui.direction." +
                              ["east", "south", "west", "north"][pipe.inlet],
                          )}{" "}
                          · {t("ui.liquid.outlet")}:{" "}
                          {t(
                            "ui.direction." +
                              ["east", "south", "west", "north"][pipe.outlet],
                          )}
                        </p>
                        <button
                          disabled={pipe.quantity > 0}
                          onClick={() =>
                            act({
                              type: "configurePipe",
                              id: pipe.id,
                              inlet: (pipe.inlet + 1) % 4,
                              outlet: (pipe.outlet + 1) % 4,
                            })
                          }
                        >
                          {t("ui.liquid.rotate")}
                        </button>
                        {[0, 1, 2, 3]
                          .filter((d) => d !== pipe.inlet && d !== pipe.outlet)
                          .map((d) => (
                            <button
                              key={d}
                              disabled={pipe.quantity > 0}
                              onClick={() =>
                                act({
                                  type: "configurePipe",
                                  id: pipe.id,
                                  inlet: pipe.inlet,
                                  outlet: d,
                                })
                              }
                            >
                              {t("ui.liquid.outlet")}:{" "}
                              {t(
                                "ui.direction." +
                                  ["east", "south", "west", "north"][d],
                              )}
                            </button>
                          ))}
                      </>
                    )}
                    {pipe?.quantity ||
                    tank?.quantity ||
                    pump?.incident?.quantity ? (
                      <p>{t("ui.liquid.drain-first")}</p>
                    ) : (
                      <button
                        onClick={() =>
                          act({
                            type: "dismantle",
                            id: (pipe ?? tank ?? pump)!.id,
                          })
                        }
                      >
                        {t("ui.liquid.reclaim")}
                      </button>
                    )}
                  </>
                )}
                {(pressureLine || pressureVessel || compressor) && (
                  <>
                    <h2>
                      {t(
                        "ui.gas." +
                          (pressureLine
                            ? "pressure-line"
                            : pressureVessel
                              ? "pressure-vessel"
                              : "compressor") +
                          ".name",
                      )}
                    </h2>
                    {(pressureLine || pressureVessel) && (
                      <p>
                        {(pressureLine ?? pressureVessel)!.materialId
                          ? materialName(
                              (pressureLine ?? pressureVessel)!.materialId!,
                            )
                          : t("ui.gas.empty")}{" "}
                        · {(pressureLine ?? pressureVessel)!.quantity} /{" "}
                        {pressureVessel?.capacity ??
                          snapshot.gasLogistics!.line.capacity}
                      </p>
                    )}
                    {compressor && (
                      <>
                        <p>{t("ui.gas.status." + compressor.status)}</p>
                        <button
                          onClick={() =>
                            act({
                              type: "setCompressorEnabled",
                              id: compressor.id,
                              enabled: !compressor.enabled,
                            })
                          }
                        >
                          {t(
                            compressor.enabled
                              ? "ui.gas.disable"
                              : "ui.gas.enable",
                          )}
                        </button>
                      </>
                    )}
                    {pressureLine && (
                      <>
                        <p>
                          {t("ui.gas.inlet")}:{" "}
                          {t(
                            "ui.direction." +
                              ["east", "south", "west", "north"][
                                pressureLine.inlet
                              ],
                          )}{" "}
                          · {t("ui.gas.outlet")}:{" "}
                          {t(
                            "ui.direction." +
                              ["east", "south", "west", "north"][
                                pressureLine.outlet
                              ],
                          )}
                        </p>
                        <button
                          disabled={pressureLine.quantity > 0}
                          onClick={() =>
                            act({
                              type: "configurePressureLine",
                              id: pressureLine.id,
                              inlet: (pressureLine.inlet + 1) % 4,
                              outlet: (pressureLine.outlet + 1) % 4,
                            })
                          }
                        >
                          {t("ui.gas.rotate")}
                        </button>
                        {[0, 1, 2, 3]
                          .filter(
                            (d) =>
                              d !== pressureLine.inlet &&
                              d !== pressureLine.outlet,
                          )
                          .map((d) => (
                            <button
                              key={d}
                              disabled={pressureLine.quantity > 0}
                              onClick={() =>
                                act({
                                  type: "configurePressureLine",
                                  id: pressureLine.id,
                                  inlet: pressureLine.inlet,
                                  outlet: d,
                                })
                              }
                            >
                              {t("ui.gas.outlet")}:{" "}
                              {t(
                                "ui.direction." +
                                  ["east", "south", "west", "north"][d],
                              )}
                            </button>
                          ))}
                      </>
                    )}
                    {pressureLine?.quantity || pressureVessel?.quantity ? (
                      <p>{t("ui.gas.drain-first")}</p>
                    ) : (
                      <button
                        onClick={() =>
                          act({
                            type: "dismantle",
                            id: (pressureLine ?? pressureVessel ?? compressor)!
                              .id,
                          })
                        }
                      >
                        {t("ui.gas.reclaim")}
                      </button>
                    )}
                  </>
                )}
                {machine && (
                  <>
                    <small className="eyebrow">
                      {machine.id.toUpperCase()} · AUTOMATED EQUIPMENT
                    </small>
                    <EquipmentIdentity
                      identity={entityIdentity(
                        "machine",
                        machine.definitionId,
                        machine.nameKey,
                        { t: (key) => t(key), exists: (key) => i18n.exists(key) },
                        { built: true },
                      )}
                    />
                    <div
                      className={
                        "status-line " +
                        (machine.status === "processing" ? "running" : "")
                      }
                    >
                      {machineStatusLabel(machine.status)}
                    </div>
                    <div className="progress-track">
                      <i style={{ width: machine.progress * 100 + "%" }} />
                    </div>
                    <div className="facts">
                      <span>
                        {selectedFuelClass
                          ? t(selectedFuelClass.nameKey)
                          : t("ui.machine.fuel.company")}{" "}
                        / batch
                        <b>{machine.fuelCost}</b>
                      </span>
                      <span>
                        Batch time<b>{machine.durationMs / 1000}s</b>
                      </span>
                      <span>
                        {t("ui.machine.wear.label")}<b>{Math.floor(machine.wear / 100)}% · {t("ui.machine.condition." + machine.physicalCondition)}</b>
                      </span>
                      <span>
                        {t("ui.machine.integrity.label")}<b>{Math.floor(machine.integrity / 100)}%</b>
                      </span>
                      {machine.role === "extractor" && machine.extractionCompatibility !== "nominal" && (
                        <span>
                          Mechanical load<b>{machine.extractionCompatibility === "strained" ? "Strained" : "Beyond capability"}</b>
                        </span>
                      )}
                    </div>
                    {machine.service && (
                      <div className="hint">
                        <p>
                          {t("ui.machine.service.requires", {
                            count: machine.service.units,
                            material: machine.service.materialId
                              ? materialName(machine.service.materialId)
                              : t("ui.machine.service.unidentified"),
                            nearby: machine.service.availableUnits,
                          })}
                        </p>
                        <button
                          type="button"
                          disabled={!machine.service.ready}
                          title={machine.service.reason ?? undefined}
                          onClick={() => act({
                            type: "serviceMachine",
                            machineId: machine.id,
                          })}
                        >
                          {t("ui.machine.service.button")}
                        </button>
                      </div>
                    )}
                    {selectedFuelClass && (
                      <p className="hint">
                        {t("ui.machine.fuel.terminal-held", {
                          count: selectedFuelClass.held,
                          module: t(
                            snapshot.terminalModules.find(
                              (entry) =>
                                entry.id === selectedFuelClass.terminalModuleId,
                            )?.nameKey ?? selectedFuelClass.terminalModuleId,
                          ),
                        })}
                        {!selectedFuelClass.unlocked
                          ? " · " + t("ui.machine.fuel.locked")
                          : ""}
                      </p>
                    )}
                    {snapshot.definitions.find((d) => d.id === machine.definitionId)!.operatingModes.length > 0 && (
                      <label className="operation-label">
                        {t("ui.machine.mode.label")}
                        <select
                          aria-label={t("ui.machine.mode.label")}
                          value={machine.operatingModeId ?? ""}
                          disabled={!!machine.job}
                          title={machine.job ? t("ui.machine.mode.busy") : undefined}
                          onChange={(e) => act({
                            type: "setOperatingMode",
                            machineId: machine.id,
                            modeId: e.target.value,
                          })}
                        >
                          {snapshot.definitions.find((d) => d.id === machine.definitionId)!.operatingModes.map((option) => (
                            <option key={option.id} value={option.id}>
                              {t(option.nameKey)}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {machine.operation && (
                      <label className="operation-label">
                        Operation
                        <select
                          aria-label="Machine operation"
                          value={machine.operation}
                          disabled={!!machine.job}
                          onChange={(e) =>
                            act({
                              type: "setOperation",
                              machineId: machine.id,
                              operation: e.target.value,
                            })
                          }
                        >
                          {snapshot.definitions
                            .find((d) => d.id === machine.definitionId)!
                            .operations.map((id) => (
                              <option value={id} key={id}>
                                {t(
                                  snapshot.operations.find((o) => o.id === id)
                                    ?.nameKey ?? id,
                                )}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                    {machine.mechanicalFailure && (
                      <div className="milestone">
                        <h3>{t("ui.machine.failure." + machine.mechanicalFailure.kind)}</h3>
                        <p>{machine.mechanicalFailure.kind === "wreck"
                          ? t("ui.machine.failure.wreck-explanation")
                          : t("ui.machine.failure.explanation", {
                              load: t("ui.machine.failure." + machine.mechanicalFailure.observedLoad),
                            })}</p>
                        {machine.salvage && (
                          <>
                            <p>{t("ui.machine.salvage.info", {
                              cargo: machine.salvage.cargoUnits,
                              liquid: machine.salvage.liquidUnits,
                              gas: machine.salvage.gasUnits,
                              structure: machine.salvage.structuralUnits,
                            })}</p>
                            {machine.salvage.reason && (
                              <p>{t("ui.machine.salvage.reason." + machine.salvage.reason)}</p>
                            )}
                            <button
                              type="button"
                              disabled={!machine.salvage.ready}
                              onClick={() => act({ type: "salvageMachine", machineId: machine.id })}
                            >
                              {t("ui.machine.salvage.button")}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                    {machine.incident && (
                      <div className="milestone">
                        <small>
                          INCIDENT LOCKOUT · {t(machine.incident.classNameKey)}
                        </small>
                        <h3>{t(machine.incident.nameKey)}</h3>
                        <p>{t(machine.incident.textKey)}</p>
                        <p>{t(machine.incident.evidenceKey)}</p>
                        <strong>{t("ui.evidence.safer-next-test")}</strong>
                        <p>{t(machine.incident.saferHintKey)}</p>
                        {Object.values(machine.incidentInventory).some(
                          (quantity) => quantity > 0,
                        ) && (
                          <>
                            <strong>{t("ui.evidence.trapped-material")}</strong>
                            {buffer(machine.incidentInventory)}
                            {machine.incidentRecovery && (
                              <div className="hint">
                                <p>{t("ui.machine.incident.recover-units", {
                                  units: machine.incidentRecovery.units,
                                  state: t("ui.machine.incident.receiver." +
                                    (machine.incidentRecovery.handlingState ?? "unavailable")),
                                })}</p>
                                {machine.incidentRecovery.reason && (
                                  <p>{t("ui.machine.salvage.reason." +
                                    machine.incidentRecovery.reason)}</p>
                                )}
                                {incidentAdvice && (
                                  <p>{t(incidentAdvice.messageKey)}</p>
                                )}
                                {incidentAdvice?.storageDefinition && (
                                  <button
                                    type="button"
                                    className="secondary"
                                    onClick={() => setTool(incidentAdvice.storageDefinition!.id)}
                                  >
                                    {t("ui.machine.incident.build-storage", {
                                      storage: t(incidentAdvice.storageDefinition.nameKey),
                                    })}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={!machine.incidentRecovery.ready}
                                  onClick={() => act({
                                    type: "recoverIncidentToReceiver", machineId: machine.id,
                                  })}
                                >{t("ui.machine.incident.recover-local")}</button>
                              </div>
                            )}
                            {incidentAdvice?.outputRecoveryAllowed && (
                              <button
                                className="primary"
                                onClick={() =>
                                  act({
                                    type: "recoverMachineIncident",
                                    machineId: machine.id,
                                  })
                                }
                              >
                                {t("ui.machine.incident.recover-output")}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                    <button
                      className="primary"
                      disabled={
                        !!machine.mechanicalFailure ||
                        (!!machine.incident &&
                        Object.values(machine.incidentInventory).some(
                          (quantity) => quantity > 0,
                        ))
                      }
                      onClick={() =>
                        act({
                          type: "setEnabled",
                          machineId: machine.id,
                          enabled: !machine.enabled,
                        })
                      }
                    >
                      {machine.mechanicalFailure
                        ? t("ui.machine.failure.recovery")
                        : machine.incident &&
                      Object.values(machine.incidentInventory).some(
                        (quantity) => quantity > 0,
                      )
                        ? "Recover trapped material first"
                        : machine.incident
                          ? "Acknowledge incident & re-enable"
                          : machine.enabled
                            ? "Stop after this batch"
                            : "Enable automatic operation"}
                    </button>
                    {machine.role === "processor" && (
                      <>
                        <h3>
                          Input{" "}
                          <small>
                            {Object.values(machine.input).reduce(
                              (a, b) => a + b,
                              0,
                            )}{" "}
                            / {machine.capacity}
                          </small>
                        </h3>
                        {buffer(machine.input)}
                      </>
                    )}
                    <h3>
                      Output{" "}
                      <small>
                        {Object.values(machine.output).reduce(
                          (a, b) => a + b,
                          0,
                        )}{" "}
                        / {machine.capacity}
                      </small>
                    </h3>
                    {buffer(machine.output)}
                    <p className="hint">
                      {snapshot.definitions
                        .find((d) => d.id === machine.definitionId)
                        ?.inputStates.includes("gas")
                        ? t("ui.gas.processor-input-help")
                        : snapshot.definitions
                              .find((d) => d.id === machine.definitionId)
                              ?.outputStates.includes("gas")
                          ? t("ui.gas.processor-output-help")
                          : snapshot.definitions
                                .find((d) => d.id === machine.definitionId)
                                ?.inputStates.includes("liquid")
                            ? t("ui.liquid.processor-input-help")
                            : snapshot.definitions
                                  .find((d) => d.id === machine.definitionId)
                                  ?.outputStates.includes("liquid")
                              ? t("ui.liquid.processor-output-help")
                              : "Cyan arrow: incoming belt. Gold arrow: outgoing belt. Unfamiliar outcomes are recorded after processing. Buffers survive disable and save/load. Dismantling needs empty buffers: drain output through belts first."}
                    </p>
                    <button
                      className="danger"
                      onClick={() => act({ type: "dismantle", id: machine.id })}
                    >
                      Dismantle & reclaim
                    </button>
                  </>
                )}
                {factory && (
                  <>
                    <small className="eyebrow">
                      {factory.width} × {factory.height} CELLS
                    </small>
                    <h2>Factory {factory.id.slice(1)}</h2>
                    <button
                      className="primary"
                      onClick={() => toggleFactory(factory.id)}
                    >
                      <Glyph type="roof" size={16} />
                      {factoryOpen
                        ? "Close roof"
                        : factoryPresentation?.certified
                          ? "Open interior"
                          : "Open interior for diagnosis"}{" "}
                      <kbd>F</kbd>
                    </button>
                    <button
                      type="button"
                      className="uy-link-btn"
                      onClick={() => setExpandedSheet("work-order")}
                    >
                      Full Work Order ↗
                    </button>
                    <p className="hint">
                      Roof state is presentation-only. Every machine, belt,
                      buffer and cargo slot continues in the detailed
                      simulation.
                    </p>
                    {factory.relocation && (
                      <div className="milestone">
                        <small>{t("ui.factory.relocation.hold")}</small>
                        <h3>
                          {factory.relocation.remainingTicks > 0
                            ? t("ui.factory.relocation.downtime", {
                                ticks: factory.relocation.remainingTicks,
                              })
                            : factory.relocation.connectionsRestored
                              ? t("ui.factory.relocation.restored")
                              : t("ui.factory.relocation.reconnect")}
                        </h3>
                        <p>
                          {t("ui.factory.relocation.requirements", {
                            count: factory.relocation.requiredConnections,
                          })}
                        </p>
                      </div>
                    )}
                    <h3>Shell reshape</h3>
                    <p className="hint">
                      Move one wall at a time around the existing interior.
                      Equipment stays at its world coordinates; ports and
                      external logistics are never moved implicitly.
                    </p>
                    <div className="button-row">
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x - 1,
                            y: factory.y,
                            width: factory.width + 1,
                            height: factory.height,
                          })
                        }
                      >
                        Expand west
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y,
                            width: factory.width + 1,
                            height: factory.height,
                          })
                        }
                      >
                        Expand east
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y - 1,
                            width: factory.width,
                            height: factory.height + 1,
                          })
                        }
                      >
                        Expand north
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y,
                            width: factory.width,
                            height: factory.height + 1,
                          })
                        }
                      >
                        Expand south
                      </button>
                    </div>
                    <div className="button-row">
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x + 1,
                            y: factory.y,
                            width: factory.width - 1,
                            height: factory.height,
                          })
                        }
                      >
                        Trim west
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y,
                            width: factory.width - 1,
                            height: factory.height,
                          })
                        }
                      >
                        Trim east
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y + 1,
                            width: factory.width,
                            height: factory.height - 1,
                          })
                        }
                      >
                        Trim north
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "reshapeFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y,
                            width: factory.width,
                            height: factory.height - 1,
                          })
                        }
                      >
                        Trim south
                      </button>
                    </div>
                    <h3>Intact relocation</h3>
                    <p className="hint">
                      {t("ui.factory.relocation.move-hint", {
                        fuel: snapshot.map.factoryRelocationFuelPerStep,
                        ticks: snapshot.map.factoryRelocationDowntimeTicks,
                      })}
                    </p>
                    <div className="button-row">
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "relocateFactory",
                            factoryId: factory.id,
                            x: factory.x - 1,
                            y: factory.y,
                          })
                        }
                      >
                        Move west
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "relocateFactory",
                            factoryId: factory.id,
                            x: factory.x + 1,
                            y: factory.y,
                          })
                        }
                      >
                        Move east
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "relocateFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y - 1,
                          })
                        }
                      >
                        Move north
                      </button>
                      <button
                        className="secondary"
                        onClick={() =>
                          act({
                            type: "relocateFactory",
                            factoryId: factory.id,
                            x: factory.x,
                            y: factory.y + 1,
                          })
                        }
                      >
                        Move south
                      </button>
                    </div>
                    <h3>External contract</h3>
                    {factoryPresentation && (
                      <div
                        className={
                          "status-line " +
                          (factoryPresentation.certified ? "running" : "")
                        }
                      >
                        {factoryPresentation.status}
                      </div>
                    )}
                    <div className="facts">
                      <span>
                        Machines<b>{factory.contract.machineCount}</b>
                      </span>
                      <span>
                        Input ports
                        <b>
                          {
                            factory.ports.filter(
                              (port) => port.role === "input",
                            ).length
                          }
                        </b>
                      </span>
                      <span>
                        Output ports
                        <b>
                          {
                            factory.ports.filter(
                              (port) => port.role === "output",
                            ).length
                          }
                        </b>
                      </span>
                    </div>
                    <div className="inventory">
                      {(
                        Object.entries(factory.contract.statusCounts) as [
                          MachineStatus,
                          number,
                        ][]
                      )
                        .filter(([, count]) => count > 0)
                        .map(([status, count]) => (
                          <div key={status}>
                            <span>{machineStatusLabel(status)}</span>
                            <b>{count}</b>
                          </div>
                        ))}
                      {factory.contract.machineCount === 0 && (
                        <span className="muted">No internal equipment</span>
                      )}
                    </div>
                    {!!Object.keys(factory.contract.gasInventory ?? {})
                      .length && (
                      <>
                        <h3>{t("ui.gas.factory-buffer")}</h3>
                        {buffer(factory.contract.gasInventory ?? {})}
                      </>
                    )}
                    {!!Object.keys(factory.contract.liquidInventory ?? {})
                      .length && (
                      <>
                        <h3>{t("ui.liquid.factory-buffer")}</h3>
                        {buffer(factory.contract.liquidInventory ?? {})}
                      </>
                    )}
                    <h3>Measured throughput</h3>
                    {factoryPresentation?.certified ? (
                      <>
                        <p className="hint">{factoryPresentation.detail}</p>
                        <h4>Inputs</h4>
                        <div className="inventory">
                          {factoryPresentation.inputs.map((rate) => (
                            <div key={"in-" + rate.materialId}>
                              <span>{rate.name}</span>
                              <b>{rate.unitsPerMinute}/min</b>
                            </div>
                          ))}
                        </div>
                        <h4>Outputs</h4>
                        <div className="inventory">
                          {factoryPresentation.outputs.map((rate) => (
                            <div key={"out-" + rate.materialId}>
                              <span>{rate.name}</span>
                              <b>{rate.unitsPerMinute}/min</b>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <p className="hint">
                        {factoryPresentation?.detail ??
                          "Contract presentation unavailable."}
                      </p>
                    )}
                    <p className="hint">
                      This is a read-only view of detailed simulation. Closing
                      the roof never replaces it with aggregate execution.
                    </p>
                    <h3>
                      {factoryOpen ? "Diagnostic buffers" : "Observed buffers"}
                    </h3>
                    {buffer(
                      snapshot.machines
                        .filter((m) => m.factoryId === factory.id)
                        .reduce<Inventory>((sum, m) => {
                          for (const [id, n] of Object.entries(m.output))
                            sum[id] = (sum[id] ?? 0) + n;
                          return sum;
                        }, {}),
                    )}
                    <h3>
                      {factoryOpen ? "Diagnostic equipment" : "Equipment"}
                    </h3>
                    {snapshot.machines
                      .filter((m) => m.factoryId === factory.id)
                      .map((m) => (
                        <button
                          className="entity-row"
                          key={m.id}
                          onClick={() => {
                            if (!mode.openFactories.includes(factory.id))
                              toggleFactory(factory.id);
                            select(m.id);
                          }}
                        >
                          <span>{t(m.nameKey)}</span>
                          <small>{machineStatusLabel(m.status)}</small>
                        </button>
                      ))}
                    <button
                      className="secondary"
                      onClick={() => setTool("port")}
                    >
                      Add a wall port
                    </button>
                    <button
                      className="danger"
                      onClick={() => act({ type: "dismantle", id: factory.id })}
                    >
                      Dismantle empty factory
                    </button>
                  </>
                )}
                {belt && (
                  <>
                    <h2>Ground belt</h2>
                    <p className="hint">
                      Direction:{" "}
                      {["east", "south", "west", "north"][belt.direction]}. One
                      cargo slot; stops when the next cell is occupied.
                    </p>
                    {belt.cargo ? (
                      buffer({ [belt.cargo]: 1 })
                    ) : (
                      <p className="muted">No cargo</p>
                    )}
                    {!belt.junction && (
                      <>
                        <h3>{t("ui.diverter.heading")}</h3>
                        <p className="hint">
                          {belt.alternate === null
                            ? t("ui.diverter.none")
                            : t("ui.diverter.status", {
                                direction: t(
                                  "ui.direction." + belt.alternate,
                                ),
                                route: t(
                                  belt.switched
                                    ? "ui.diverter.route-name.alternate"
                                    : "ui.diverter.route-name.primary",
                                ),
                              })}
                        </p>
                        <button
                          className="secondary"
                          onClick={() =>
                            act({ type: "rotateDivert", beltId: belt.id })
                          }
                        >
                          {t("ui.diverter.cycle")}
                        </button>
                        <button
                          className="secondary"
                          disabled={!belt.switched}
                          onClick={() =>
                            act({
                              type: "setDivertRoute",
                              beltId: belt.id,
                              route: "primary",
                            })
                          }
                        >
                          {t("ui.diverter.select-primary")}
                        </button>
                        <button
                          className="secondary"
                          disabled={
                            belt.alternate === null || belt.switched
                          }
                          onClick={() =>
                            act({
                              type: "setDivertRoute",
                              beltId: belt.id,
                              route: "alternate",
                            })
                          }
                        >
                          {t("ui.diverter.select-alternate")}
                        </button>
                      </>
                    )}
                    <h3>
                      {belt.junction
                        ? t(
                            snapshot.junctionDefinitions.find(
                              (d) => d.id === belt.junction!.definitionId,
                            )?.nameKey ?? "ui.junction.upgrade",
                          )
                        : t("ui.junction.upgrade")}
                    </h3>
                    <p className="hint">
                      {t(
                        belt.junction?.crossing
                          ? "ui.crossing.rule"
                          : "ui.junction.rule",
                      )}
                    </p>
                    {snapshot.junctionDefinitions
                      .filter((d) => d.id !== belt.junction?.definitionId)
                      .map((d) => (
                        <button
                          className="secondary"
                          key={d.id}
                          onClick={() =>
                            act({
                              type: "configureJunction",
                              beltId: belt.id,
                              definitionId: d.id,
                              direction: belt.direction,
                              branch: belt.junction?.branch ?? 1,
                            })
                          }
                        >
                          {t(d.nameKey)} ·{" "}
                          {t("ui.junction.cost-label", {
                            cost:
                              d.cost -
                              (snapshot.junctionDefinitions.find(
                                (old) => old.id === belt.junction?.definitionId,
                              )?.cost ?? 0),
                          })}
                        </button>
                      ))}
                    {belt.junction && (
                      <>
                        {belt.junction.crossing ? (
                          <>
                            <p className="hint">
                              {t("ui.crossing.signal", {
                                axis: t(
                                  belt.junction.crossing.axis === 0
                                    ? "ui.crossing.horizontal"
                                    : "ui.crossing.vertical",
                                ),
                                steps: belt.junction.crossing.remaining,
                              })}
                            </p>
                            {belt.junction.crossing.pending !== null && (
                              <p className="hint">
                                {t("ui.crossing.pending", {
                                  axis: t(
                                    belt.junction.crossing.pending === 0
                                      ? "ui.crossing.horizontal"
                                      : "ui.crossing.vertical",
                                  ),
                                })}
                              </p>
                            )}
                            {belt.junction.crossing.held !== null && (
                              <p className="hint">
                                {t("ui.crossing.held", {
                                  axis: t(
                                    belt.junction.crossing.held === 0
                                      ? "ui.crossing.horizontal"
                                      : "ui.crossing.vertical",
                                  ),
                                  direction: t(
                                    "ui.direction." +
                                      ["east", "south", "west", "north"][
                                        beltArms(
                                          {
                                            junctions:
                                              snapshot.junctionDefinitions,
                                          },
                                          belt,
                                        ).outlets[belt.junction.crossing.held]
                                      ],
                                  ),
                                })}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="hint">
                            {t("ui.junction.preferred")}:{" "}
                            {t(
                              "ui.direction." +
                                ["east", "south", "west", "north"][
                                  (snapshot.junctionDefinitions.find(
                                    (d) => d.id === belt.junction!.definitionId,
                                  )?.kind === "merger"
                                    ? beltArms(
                                        {
                                          junctions:
                                            snapshot.junctionDefinitions,
                                        },
                                        belt,
                                      ).inlets
                                    : beltArms(
                                        {
                                          junctions:
                                            snapshot.junctionDefinitions,
                                        },
                                        belt,
                                      ).outlets)[belt.junction.cursor]
                                ],
                            )}
                          </p>
                        )}
                        <button
                          className="secondary"
                          onClick={() =>
                            act({
                              type: "configureJunction",
                              beltId: belt.id,
                              definitionId: belt.junction!.definitionId,
                              direction: (belt.direction + 1) % 4,
                              branch: belt.junction!.branch,
                            })
                          }
                        >
                          {t(
                            belt.junction.crossing
                              ? "ui.crossing.rotate"
                              : "ui.junction.rotate",
                          )}
                        </button>
                        <button
                          className="secondary"
                          onClick={() =>
                            act({
                              type: "configureJunction",
                              beltId: belt.id,
                              definitionId: belt.junction!.definitionId,
                              direction: belt.direction,
                              branch: belt.junction!.branch === 1 ? -1 : 1,
                            })
                          }
                        >
                          {t("ui.junction.mirror")}
                        </button>
                        <button
                          className="secondary"
                          onClick={() =>
                            act({
                              type: "configureJunction",
                              beltId: belt.id,
                              definitionId: null,
                              direction: belt.direction,
                              branch: 1,
                            })
                          }
                        >
                          {t(
                            belt.junction.crossing
                              ? "ui.crossing.remove"
                              : "ui.junction.remove",
                          )}
                        </button>
                      </>
                    )}
                    <button
                      className="danger"
                      onClick={() => act({ type: "dismantle", id: belt.id })}
                    >
                      {belt.junction
                        ? t("ui.junction.reclaim")
                        : "Reclaim belt & cargo"}
                    </button>
                  </>
                )}
                {storage && (
                  <>
                    <small className="eyebrow">
                      {storage.id.toUpperCase()} · BULK STORAGE
                    </small>
                    <EquipmentIdentity
                      identity={entityIdentity(
                        "storage",
                        storage.definitionId,
                        snapshot.storageDefinitions.find(
                          (d) => d.id === storage.definitionId,
                        )?.nameKey ?? storage.definitionId,
                        { t: (key) => t(key), exists: (key) => i18n.exists(key) },
                        { built: true },
                      )}
                    />
                    <div className="facts">
                      <span>
                        Stored
                        <b>
                          {Object.values(storage.inventory).reduce(
                            (a, b) => a + b,
                            0,
                          )}{" "}
                          / {storage.capacity}
                        </b>
                      </span>
                    </div>
                    {buffer(storage.inventory)}
                    <p className="hint">
                      Belts move any material in and out. Empty storage before
                      dismantling.
                    </p>
                    <button
                      className="danger"
                      onClick={() => act({ type: "dismantle", id: storage.id })}
                    >
                      Dismantle empty storage
                    </button>
                  </>
                )}
                {portFactory && !belt && !machine && (
                  <>
                    <h2>Wall port</h2>
                    <p className="hint">
                      Place a belt on this cell with the same flow direction.
                      Remove that belt before reclaiming the port.
                    </p>
                    <button
                      className="danger"
                      onClick={() =>
                        act({ type: "dismantle", id: mode.selected! })
                      }
                    >
                      Reclaim port
                    </button>
                  </>
                )}
                {deposit && (
                  <>
                    <small className="eyebrow">{t("ui.deposit.eyebrow")}</small>
                    <EquipmentIdentity
                      identity={entityIdentity(
                        "deposit",
                        deposit.id,
                        i18n.exists("deposit." + deposit.id + ".name")
                          ? "deposit." + deposit.id + ".name"
                          : snapshot.materials.find((m) => m.id === deposit.material)?.nameKey ?? "ui.deposit.eyebrow",
                        { t: (key) => t(key), exists: (key) => i18n.exists(key) },
                        { built: true },
                      )}
                    />
                    {i18n.exists("material." + deposit.material + ".description") && (
                      <p className="identity-description">
                        {t("material." + deposit.material + ".description")}
                      </p>
                    )}
                    <div className="facts">
                      <span>
                        {t("ui.deposit.remaining")}<b>{deposit.remaining}</b>
                      </span>
                    </div>
                    <p className="hint">{t("ui.deposit.hint")}</p>
                    <button
                      className="primary"
                      onClick={() => setTool("extractor")}
                    >
                      Place {toolName("extractor").toLowerCase()}
                    </button>
                  </>
                )}
              </>
            )}
            {panel === "knowledge" && (
              <>
                <h2>{t("ui.knowledge.heading")}</h2>
                <p className="hint">
                  {t("ui.knowledge.intro")}
                </p>
                {snapshot.knowledgeInsights.length > 0 && (
                  <>
                    <h3>{t("ui.knowledge.insights.heading")}</h3>
                    {snapshot.knowledgeInsights
                      .filter((entry) =>
                        knowledgeVisible(
                          knowledgeFilter,
                          entry.kind === "branch"
                            ? "insight-branch"
                            : "insight-other",
                        ),
                      )
                      .map((entry) => (
                      <article
                        className="observation"
                        key={"insight-" + entry.id}
                      >
                        <small>
                          {t(
                            "ui.knowledge.insight." + entry.kind,
                          ).toUpperCase()}
                        </small>
                        <h3>{materialName(entry.materialId)}</h3>
                        <p>{t(entry.textKey)}</p>
                      </article>
                    ))}
                  </>
                )}
                {snapshot.hazardEvidence
                  .filter(() => knowledgeVisible(knowledgeFilter, "hazard"))
                  .map((entry) => {
                  const operationKey = snapshot.operations.find(
                    (op) => op.id === entry.operationId,
                  )?.nameKey;
                  const operationName = operationKey
                    ? t(operationKey)
                    : "Unknown operation";
                  const setupName = entry.setupNameKey
                    ? t(entry.setupNameKey)
                    : null;
                  return (
                    <article className="observation" key={"hazard-" + entry.id}>
                      <small>
                        HAZARD EVIDENCE · {t(entry.classNameKey).toUpperCase()}
                      </small>
                      <h3>{t(entry.nameKey)}</h3>
                      <p>{t(entry.textKey)}</p>
                      <p>{t(entry.evidenceKey)}</p>
                      <strong>{t("ui.evidence.safer-next-test")}</strong>
                      <p>{t(entry.saferHintKey)}</p>
                      <span>
                        {materialName(entry.inputId)} → {operationName}
                        {setupName ? " · " + setupName : ""}
                      </span>
                    </article>
                  );
                })}
                {snapshot.knowledgeEntries
                  .filter((entry) =>
                    knowledgeVisible(
                      knowledgeFilter,
                      entry.state === "hinted" ? "hinted" : "confirmed",
                    ),
                  )
                  .map((entry) => {
                  const operationKey = snapshot.operations.find(
                    (op) => op.id === entry.operationId,
                  )?.nameKey;
                  const operationName = operationKey
                    ? t(operationKey)
                    : "Unknown operation";
                  const setupName = entry.setupNameKey
                    ? t(entry.setupNameKey)
                    : null;
                  return (
                    <article className="observation" key={entry.id}>
                      <small>
                        {entry.state === "hinted"
                          ? t("ui.evidence.unconfirmed")
                          : entry.initial
                            ? t("ui.evidence.known-method")
                            : t("ui.evidence.observed")}{" "}
                        · {operationName.toUpperCase()}
                      </small>
                      <h3>
                        {entry.state === "hinted"
                          ? "Outcome unconfirmed"
                          : materialName(entry.outputId!)}
                      </h3>
                      <p>
                        {entry.state === "hinted"
                          ? "This setup has been tried. Its result is not confirmed yet."
                          : t(entry.textKey!)}
                      </p>
                      <span>
                        {materialName(entry.inputId)} → {operationName}
                        {setupName ? " · " + setupName : ""}
                      </span>
                    </article>
                  );
                })}
              </>
            )}
            {panel === "terminal" && (
              <>
                <small className="eyebrow">{t("ui.terminal.uplink")}</small>
                <h2>{t("ui.terminal.heading")}</h2>
                <div className="facts">
                  <span>
                    Exported<b data-testid="exported">{snapshot.exported}</b>
                  </span>
                  <span>
                    Obligation<b>{snapshot.debt} fuel</b>
                  </span>
                </div>
                {snapshot.milestone && (
                  <div className="milestone">◇ FIRST EXPORT CONFIRMED</div>
                )}
                <h3>{t("ui.terminal.milestones.heading")}</h3>
                {snapshot.milestones.map((milestone) => (
                  <article className="observation" key={milestone.id}>
                    <small>
                      {t(
                        milestone.completed
                          ? "ui.terminal.milestone.completed"
                          : "ui.terminal.milestone.pending",
                      )}
                    </small>
                    <h3>{t(milestone.nameKey)}</h3>
                    <p>{t(milestone.hintKey)}</p>
                  </article>
                ))}
                <h3>{t("ui.terminal.market-bulletins.heading")}</h3>
                <p className="hint">
                  {t("ui.terminal.market-bulletins.hint")}
                </p>
                {snapshot.marketBulletins.length ? (
                  snapshot.marketBulletins.map((bulletin) => (
                    <article className="observation" key={bulletin.id}>
                      <small>
                        {t("ui.terminal.market-bulletin.meta", {
                          material: materialName(bulletin.materialId),
                          direction: bulletin.demandDeltaBps > 0 ? "+" : "",
                          delta: Math.round(bulletin.demandDeltaBps / 100),
                        })}
                      </small>
                      <h3>{t(bulletin.nameKey)}</h3>
                      <p>{t(bulletin.briefKey)}</p>
                    </article>
                  ))
                ) : (
                  <p className="hint">
                    {t("ui.terminal.market-bulletins.empty")}
                  </p>
                )}
                <h3 id="terminal-work">{t("ui.terminal.opportunities.heading")}</h3>
                <p className="hint">{t("ui.terminal.opportunities.hint")}</p>
                {snapshot.opportunities.length ? (
                  snapshot.opportunities.map((opportunity) => {
                    const operation =
                        opportunity.kind === "directive"
                          ? snapshot.operations.find(
                              (entry) => entry.id === opportunity.operationId,
                            )
                          : null,
                      operationName = operation
                        ? t(operation.nameKey)
                        : t("ui.terminal.opportunity.experiment-fallback"),
                      rewardSupply =
                        opportunity.kind === "property-directive" &&
                        opportunity.rewardImportSupplyId
                          ? snapshot.importSupplies.find(
                              (entry) =>
                                entry.id === opportunity.rewardImportSupplyId,
                            )
                          : null;
                    return (
                      <article className="observation" key={opportunity.id}>
                        <small>
                          {opportunity.kind === "order"
                            ? t("ui.terminal.opportunity.order-meta", {
                                reward: opportunity.rewardFuel,
                              })
                            : opportunity.kind === "property-directive" &&
                                rewardSupply
                              ? t("ui.terminal.opportunity.property-meta", {
                                  supply: t(rewardSupply.nameKey),
                                })
                              : opportunity.kind === "property-directive" &&
                                  opportunity.rewardImportSupplyId
                                ? t("ui.terminal.opportunity.research-meta")
                                : t("ui.terminal.opportunity.directive-meta", {
                                    reward: opportunity.rewardFuel,
                                  })}
                        </small>
                        <h3>{t(opportunity.nameKey)}</h3>
                        <p>{t(opportunity.briefKey)}</p>
                        <span>
                          {opportunity.kind === "order"
                            ? t("ui.terminal.opportunity.order-progress", {
                                material: materialName(opportunity.materialId),
                                progress: opportunity.progress,
                                quantity: opportunity.quantity,
                              })
                            : opportunity.kind === "property-directive"
                              ? t(
                                  "ui.terminal.opportunity.property-progress",
                                  {
                                    material: materialName(
                                      opportunity.targetMaterialId,
                                    ),
                                    property: t(opportunity.propertyKey),
                                  },
                                )
                              : opportunity.setupNameKey
                                ? t(
                                    "ui.terminal.opportunity.directive-progress-setup",
                                    {
                                      material: materialName(
                                        opportunity.inputMaterialId,
                                      ),
                                      operation: operationName,
                                      setup: t(opportunity.setupNameKey),
                                    },
                                  )
                                : t(
                                    "ui.terminal.opportunity.directive-progress",
                                    {
                                      material: materialName(
                                        opportunity.inputMaterialId,
                                      ),
                                      operation: operationName,
                                    },
                                  )}
                        </span>
                      </article>
                    );
                  })
                ) : (
                  <p className="hint">{t("ui.terminal.opportunities.empty")}</p>
                )}
                <h3 id="terminal-handling">{t("ui.terminal.module.heading")}</h3>
                {snapshot.terminalModules.map((d) => (
                  <div className="opportunity" key={d.id}>
                    <h4>{t(d.nameKey)}</h4>
                    <p>
                      {t("ui.terminal.module.meta", {
                        quantity: d.contents.quantity,
                        capacity: d.capacity,
                        cost: d.cost,
                      })}
                    </p>
                    <p>
                      {d.contents.materialId
                        ? materialName(d.contents.materialId)
                        : t("ui.terminal.module.empty")}
                    </p>
                    <p className="hint">
                      {t("ui.terminal.module.inlet", {
                        x: snapshot.map.terminal.x + d.inlet.x,
                        y: snapshot.map.terminal.y + d.inlet.y,
                        side: t("ui.direction." + d.inlet.side),
                      })}
                    </p>
                    {d.blockedReason && (
                      <p className="hint">
                        {t("ui.terminal.module.result." + d.blockedReason)}
                      </p>
                    )}
                    <button
                      disabled={d.installed ? !d.canRemove : !d.canInstall}
                      onClick={() =>
                        act({
                          type: d.installed
                            ? "removeTerminalModule"
                            : "installTerminalModule",
                          definitionId: d.id,
                        })
                      }
                    >
                      {t(
                        d.installed
                          ? "ui.terminal.module.remove"
                          : "ui.terminal.module.install",
                        { module: t(d.nameKey) },
                      )}
                    </button>
                  </div>
                ))}
                <h3>{t("ui.terminal.import.heading")}</h3>
                <p className="hint">{t("ui.terminal.import.hint")}</p>
                <p>
                  {t("ui.terminal.import.capacity", {
                    used: Object.values(snapshot.importStaging).reduce(
                      (sum, units) => sum + units,
                      0,
                    ),
                    capacity: snapshot.map.terminalShipmentCapacity,
                  })}
                </p>
                <p className="hint">
                  {t("ui.terminal.import.outlet", {
                    x: snapshot.importOutlet.x,
                    y: snapshot.importOutlet.y,
                    side: t("ui.direction." + snapshot.importOutlet.direction),
                  })}
                </p>
                {snapshot.importSupplies.map((supply) => (
                  <article className="observation" key={supply.id}>
                    <small>
                      {t("ui.terminal.import.meta", {
                        quantity: supply.quantity,
                        cost: supply.fuelCost,
                      })}
                    </small>
                    <h3>{t(supply.nameKey)}</h3>
                    <p>{t(supply.briefKey)}</p>
                    <span>
                      {t("ui.terminal.import.held", {
                        material: materialName(supply.materialId),
                        quantity: supply.held,
                      })}
                    </span>
                    {supply.allocations > 0 && (
                      <span>
                        {t("ui.terminal.import.allocation", {
                          count: supply.allocations,
                        })}
                      </span>
                    )}
                    <button
                      className="secondary"
                      disabled={!supply.eligible}
                      onClick={() =>
                        act({ type: "requestImport", supplyId: supply.id })
                      }
                    >
                      {t("ui.terminal.import.request", {
                        supply: t(supply.nameKey),
                      })}
                    </button>
                    {!supply.eligible && supply.reason && (
                      <span>
                        {t("ui.terminal.import.result." + supply.reason)}
                      </span>
                    )}
                  </article>
                ))}
                <h3 id="terminal-shipment">{t("ui.terminal.shipment.heading")}</h3>
                <p className="hint">{t("ui.terminal.shipment.hint")}</p>
                <p>
                  {t("ui.terminal.shipment.capacity", {
                    selected: shipmentSelected,
                    capacity: snapshot.map.terminalShipmentCapacity,
                  })}
                </p>
                {snapshot.materials
                  .filter((material) => exchangeFor(material.id))
                  .map((material) => {
                    const listing = exchangeFor(material.id)!;
                    const available = terminalQuantity(material.id);
                    const handlingLocked =
                      listing.handling !== null && !listing.handling.unlocked;
                    const maxQty = Math.min(
                      available,
                      snapshot.map.terminalShipmentCapacity,
                    );
                    const qty = snapshot.shipmentManifest[material.id] ?? 0;
                    return (
                      <div className="policy" key={"manifest-" + material.id}>
                        <div>
                          <i style={{ background: material.color }} />
                          <span>
                            {t(material.nameKey)}
                            <small>{available} physically staged</small>
                          </span>
                        </div>
                        <div className="uy-stepper">
                          <button
                            type="button"
                            aria-label={"Decrease " + t(material.nameKey)}
                            disabled={handlingLocked || available === 0 || qty <= 0}
                            onClick={() =>
                              act({
                                type: "setShipmentQuantity",
                                materialId: material.id,
                                quantity: Math.max(0, qty - 1),
                              })
                            }
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={maxQty}
                            step={1}
                            disabled={handlingLocked || available === 0}
                            aria-label={t("ui.terminal.shipment.quantity", {
                              material: t(material.nameKey),
                            })}
                            value={qty}
                            onChange={(e) =>
                              act({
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
                            disabled={handlingLocked || available === 0 || qty >= maxQty}
                            onClick={() =>
                              act({
                                type: "setShipmentQuantity",
                                materialId: material.id,
                                quantity: Math.min(maxQty, qty + 1),
                              })
                            }
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                <button
                  className="primary"
                  disabled={shipmentSelected === 0}
                  onClick={() => act({ type: "dispatchShipment" })}
                >
                  {t("ui.terminal.shipment.dispatch")}
                </button>
                <h3>Terminal staging & policies</h3>
                <p className="hint">
                  Exportable cargo remains physical at the terminal. Use a
                  manifest for exact one-off shipments, or keep legacy
                  auto-export enabled for continuous flow. Both paths share the
                  same cargo capacity and handling gates. Reserved{" "}
                  {materialName(snapshot.map.buildMaterial).toLowerCase()} fund
                  construction. Exports repay obligations before allocating
                  fuel.
                </p>
                {snapshot.materials.map((m) => (
                  <div className="policy" key={m.id}>
                    <div>
                      <i style={{ background: m.color }} />
                      <span>
                        {t(m.nameKey)}
                        <small>
                          {(m.id === snapshot.map.buildMaterial
                            ? snapshot.stock[m.id]
                            : m.handlingState === "solid"
                              ? snapshot.staging[m.id]
                              : snapshot.terminalModules.reduce(
                                  (n, d) =>
                                    n +
                                    (d.contents.materialId === m.id
                                      ? d.contents.quantity
                                      : 0),
                                  0,
                                )) ?? 0}{" "}
                          {m.id === snapshot.map.buildMaterial
                            ? "reserved"
                            : m.handlingState === "solid"
                              ? "staged"
                              : t("ui.terminal.module.staged")}{" "}
                          {exchangeFor(m.id)
                            ? "· " +
                              exchangeFor(m.id)!.compensationPerUnit +
                              " fuel/unit · " +
                              Math.round(exchangeFor(m.id)!.demandBps / 100) +
                              "% demand · " +
                              Math.round(
                                exchangeFor(m.id)!.saturationBps / 100,
                              ) +
                              "% saturated"
                            : ""}
                          {exchangeFor(m.id)?.handling
                            ? " · " +
                              t(
                                exchangeFor(m.id)!.handling!.unlocked
                                  ? "ui.terminal.handling.ready"
                                  : "ui.terminal.handling.locked",
                                {
                                  capability: t(
                                    exchangeFor(m.id)!.handling!.nameKey,
                                  ),
                                },
                              )
                            : ""}
                        </small>
                      </span>
                    </div>
                    <select
                      aria-label={t(m.nameKey) + " policy"}
                      value={snapshot.policies[m.id] ?? "keep"}
                      onChange={(e) =>
                        act({
                          type: "setPolicy",
                          materialId: m.id,
                          policy: e.target.value as "keep" | "export",
                        })
                      }
                    >
                      <option value="keep">Keep</option>
                      {exchangeFor(m.id) && (
                        <option value="export">Auto-export</option>
                      )}
                    </select>
                  </div>
                ))}
                <h3 id="terminal-company">{t("ui.terminal.assistance.heading")}</h3>
                <p className="hint">
                  {t(
                    snapshot.company.standing === "clear"
                      ? "ui.terminal.assistance.clear"
                      : "ui.terminal.assistance.recovery",
                  )}
                  {snapshot.company.standing === "recovery"
                    ? " · " +
                      t("ui.terminal.assistance.progress", {
                        progress: snapshot.company.recoveryNetFuel,
                        target: snapshot.company.recoveryTargetNetFuel,
                      })
                    : ""}
                </p>
                {snapshot.assistance.map((assistance) => (
                  <article className="observation" key={assistance.id}>
                    <small>
                      {t("ui.terminal.assistance.package-meta", {
                        grant: assistance.grantFuel,
                        obligation: assistance.nextObligationFuel,
                      })}
                    </small>
                    <h3>{t(assistance.nameKey)}</h3>
                    <p>{t(assistance.briefKey)}</p>
                    <button
                      className="secondary"
                      disabled={!assistance.eligible}
                      onClick={() =>
                        act({
                          type: "assistance",
                          packageId: assistance.id,
                        })
                      }
                    >
                      {t("ui.terminal.assistance.request")}
                    </button>
                    {!assistance.eligible && assistance.reason && (
                      <span>
                        {t(
                          assistance.reason === "obligation-open"
                            ? "ui.terminal.assistance.unavailable-obligation"
                            : "ui.terminal.assistance.unavailable-fuel",
                        )}
                      </span>
                    )}
                  </article>
                ))}
              </>
            )}
            {panel === "configuration" && (
              <>
                <h2>Game Configuration</h2>
                <p className="hint">
                  Camera, controls, and interface preferences are stored on
                  this device, separately from expedition saves.
                </p>
                <section className="configuration-section">
                  <small className="eyebrow">CAMERA</small>
                  <label className="configuration-option">
                    <span>
                      Smooth camera motion
                      <small>Ease camera movement instead of snapping.</small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label="Smooth camera motion"
                      checked={preferences.camera.smooth}
                      onChange={(event) =>
                        updateCamera({ smooth: event.currentTarget.checked })
                      }
                    />
                  </label>
                  {(
                    [
                      ["panSpeed", "Pan speed", "How quickly the camera moves"],
                      [
                        "zoomSensitivity",
                        "Zoom sensitivity",
                        "How much each wheel or pinch step changes the view",
                      ],
                      [
                        "inertia",
                        "Camera inertia",
                        "How gently camera movement settles",
                      ],
                    ] as const
                  ).map(([key, title, description]) => (
                    <label className="configuration-range" key={key}>
                      <span>
                        {title}
                        <small>{description}</small>
                      </span>
                      <input
                        type="range"
                        aria-label={title}
                        min={CAMERA_TUNING_BOUNDS[key].min}
                        max={CAMERA_TUNING_BOUNDS[key].max}
                        step={CAMERA_TUNING_BOUNDS[key].step}
                        value={preferences.camera[key]}
                        onChange={(event) =>
                          updateCamera({
                            [key]: Number(event.currentTarget.value),
                          })
                        }
                    />
                      <output>{preferences.camera[key].toFixed(1)}×</output>
                    </label>
                  ))}
                </section>
                <section className="configuration-section">
                  <small className="eyebrow">CONTROLS</small>
                  <label className="configuration-option">
                    <span>
                      Invert mouse wheel zoom
                      <small>Reverse the wheel direction for zooming.</small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label="Invert mouse wheel zoom"
                      checked={preferences.controls.invertWheelZoom}
                      onChange={(event) =>
                        commitPreferences({
                          ...preferences,
                          controls: {
                            ...preferences.controls,
                            invertWheelZoom: event.currentTarget.checked,
                          },
                        })
                      }
                    />
                  </label>
                </section>
                <section className="configuration-section">
                  <small className="eyebrow">INTERFACE & ACCESSIBILITY</small>
                  <label className="configuration-option">
                    <span>
                      Show FPS
                      <small>
                        Display an unobtrusive frame rate counter during play.
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label="Show FPS"
                      checked={preferences.interface.showFps}
                      onChange={(event) =>
                        commitPreferences({
                          ...preferences,
                          interface: {
                            ...preferences.interface,
                            showFps: event.currentTarget.checked,
                          },
                        })
                      }
                    />
                  </label>
                  <label className="configuration-option">
                    <span>
                      Construction & production sounds
                      <small>Mute all in-world feedback without muting the browser.</small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label="Construction & production sounds"
                      checked={preferences.interface.soundEffects}
                      onChange={(event) =>
                        commitPreferences({
                          ...preferences,
                          interface: {
                            ...preferences.interface,
                            soundEffects: event.currentTarget.checked,
                          },
                        })
                      }
                    />
                  </label>
                  <label className="configuration-option">
                    <span>
                      Reduce motion
                      <small>
                        System follows your device preference. On disables
                        decorative easing; Off allows game motion.
                      </small>
                    </span>
                    <select
                      aria-label="Reduce motion"
                      value={preferences.accessibility.reducedMotion}
                      onChange={(event) =>
                        commitPreferences({
                          ...preferences,
                          accessibility: {
                            reducedMotion: event.currentTarget.value as
                              GamePreferences["accessibility"]["reducedMotion"],
                          },
                        })
                      }
                    >
                      <option value="system">System</option>
                      <option value="on">On</option>
                      <option value="off">Off</option>
                    </select>
                  </label>
                  <label className="configuration-option">
                    <span>
                      Promote last-used group tool
                      <small>
                        Make the most recently chosen tool the primary of its
                        build group.
                      </small>
                    </span>
                    <input
                      type="checkbox"
                      aria-label="Promote last-used group tool"
                      checked={preferences.buildPalette.promoteLastUsed}
                      onChange={(event) =>
                        setPromoteLastUsed(event.currentTarget.checked)
                      }
                    />
                  </label>
                </section>
                <button className="secondary" onClick={resetPreferences}>
                  Reset configuration to defaults
                </button>
                <p className="hint">
                  Configuration version {preferences.version}. These
                  preferences persist independently of your saved world.
                </p>
              </>
            )}
            {panel === "menu" && (
              <>
                <h2>Expedition controls</h2>
                <details className="bulletin-history">
                  <summary>{t("ui.proclamation.history")}</summary>
                  {bulletins.length === 0 ? (
                    <p>{t("ui.proclamation.history-empty")}</p>
                  ) : (
                    <ol>
                      {[...bulletins].reverse().map((entry) => {
                        const text = proclamationText(entry, {
                          t: (key, params) => t(key, params),
                          exists: (key) => i18n.exists(key),
                          toolName: (tool) => toolName(tool as Tool),
                        });
                        return (
                          <li key={entry.id}>
                            <strong>{text.title}</strong>
                            <span>{text.body}</span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </details>
                <button
                  className="secondary"
                  onClick={() => setPanel("configuration")}
                >
                  <Glyph type="settings" size={17} />
                  Game settings &amp; controls
                </button>
                <button className="secondary" onClick={requestMainMenu}>
                  Return to Main Menu
                </button>
                <ExpeditionArchive
                  listing={archiveView}
                  error={archiveError}
                  activeSlotId={session.activeSlotId()}
                  activeFingerprint={session.activePackFingerprint()}
                  onRecover={() => {
                    const result = session.recoverArchive(window.localStorage);
                    archiveAction(result);
                    return result;
                  }}
                  onSave={() => {
                    const result = session.save(window.localStorage);
                    archiveAction(result);
                    return result;
                  }}
                  onCreate={(name) => {
                    const result = session.createSlot(window.localStorage, name);
                    archiveAction(result, result.ok, true);
                    return result;
                  }}
                  onLoad={(id) => {
                    const result = session.loadSlot(window.localStorage, id);
                    archiveAction(result, result.ok);
                    return result;
                  }}
                  onRename={(id, name) => {
                    const result = session.renameSlot(window.localStorage, id, name);
                    archiveAction(result);
                    return result;
                  }}
                  onDelete={(id) => {
                    const result = session.deleteSlot(window.localStorage, id);
                    archiveAction(result);
                    return result;
                  }}
                  onImportLegacy={(key, name) => {
                    const result = session.importLegacy(window.localStorage, key, name);
                    archiveAction(result, result.ok);
                    return result;
                  }}
                />
                <section className="configuration-section">
                  <h3>Offline content packs</h3>
                  <p className="hint">Import a validated Studio JSON bundle into this already-built client. Selecting it always starts a NEW expedition; existing saves stay separate.</p>
                  <p className="hint">Active: {session.activePackFingerprint() ? "Imported · " + session.activePackFingerprint()!.slice(0, 12) : "Built-in content"}</p>
                  <label className="configuration-option">
                    <span>Choose Studio JSON bundle (max 2 MiB)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      aria-label="Choose Studio JSON content pack"
                      onChange={(event) => {
                        void importPack(event.currentTarget.files?.[0]);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {pendingPack && (
                    <div className="reset-confirm">
                      <p>Validated SHA-256: {pendingPack.fingerprint.slice(0, 16)}. Start a NEW expedition? Unsaved world progress will be lost; all existing saved worlds remain stored.</p>
                      <button className="primary" onClick={requestMainMenu}>
                        Return to Main Menu to use this pack
                      </button>
                      <button className="secondary" onClick={() => setPendingPack(null)}>Cancel import</button>
                    </div>
                  )}
                  {activePack && (
                    <button className="secondary" onClick={requestMainMenu}>
                      Return to Main Menu to switch to built-in content
                    </button>
                  )}
                </section>
                <h3>Controls</h3>
                <dl className="controls-list">
                  <dt>Pan</dt>
                  <dd>WASD / arrows / right-drag</dd>
                  <dt>Zoom</dt>
                  <dd>Mouse wheel</dd>
                  <dt>Rotate</dt>
                  <dd>R</dd>
                  <dt>Cancel / close</dt>
                  <dd>Esc</dd>
                  <dt>Center site</dt>
                  <dd>Home</dd>
                  <dt>Factory roof</dt>
                  <dd>Select factory + F</dd>
                  <dt>Build groups</dt>
                  <dd>1–8 · tap selects, hold opens group</dd>
                  <dt>Open group</dt>
                  <dd>1–N selects the shown child</dd>
                  <dt>Dismantle</dt>
                  <dd>X</dd>
                </dl>
              </>
            )}
        </IndustrialPanelFrame>
      )}
      <div className="build-zone">
        {mode.tool === "demolish" && (
          <section className="dismantle-modes" aria-label={t("ui.dismantle.mode.label")}>
            <span>{t("ui.dismantle.mode.label")}</span>
            {([
              ["single", "ui.dismantle.mode.single"],
              ["area-all", "ui.dismantle.mode.all"],
              ["area-exact", "ui.dismantle.mode.exact"],
              ["area-family", "ui.dismantle.mode.family"],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                data-testid={`dismantle-mode-${value}`}
                aria-pressed={mode.dismantleMode === value}
                className={mode.dismantleMode === value ? "active" : ""}
                onClick={() => chooseDismantleMode(value)}
              >
                {t(label)}
              </button>
            ))}
            {mode.dismantleMode !== "single" && (
              <button
                type="button"
                data-testid="keyboard-area-toggle"
                aria-expanded={keyboardAreaOpen}
                onClick={() => setKeyboardAreaOpen((open) => !open)}
              >
                {t("ui.dismantle.keyboard.toggle")}
              </button>
            )}
            {mode.dismantleMode !== "single" && (
              <button
                type="button"
                className="touch-area-arm"
                data-testid="dismantle-touch-arm"
                aria-pressed={mode.touchAreaArmed}
                onClick={() => setMode((m) => ({ ...m, touchAreaArmed: true }))}
              >
                {t(mode.touchAreaArmed ? "ui.dismantle.touch.armed" : "ui.dismantle.touch.arm")}
              </button>
            )}
          </section>
        )}
        {mode.tool === "demolish" && mode.dismantleMode !== "single" && keyboardAreaOpen && (
          <form
            className="keyboard-area-form"
            data-testid="keyboard-area-form"
            aria-label={t("ui.dismantle.keyboard.label")}
            onSubmit={(event) => {
              event.preventDefault();
              reviewKeyboardArea();
            }}
          >
            {(["fromX", "fromY", "toX", "toY"] as const).map((name) => (
              <label key={name}>
                {t(`ui.dismantle.keyboard.${name.toLowerCase()}`)}
                <input
                  required
                  type="number"
                  step="1"
                  min="0"
                  max={name.endsWith("X") ? snapshot.map.width - 1 : snapshot.map.height - 1}
                  value={keyboardBounds[name]}
                  onChange={(event) => {
                    const value = event.target.valueAsNumber;
                    if (Number.isFinite(value))
                      setKeyboardBounds((bounds) => ({
                        ...bounds,
                        [name]: Math.trunc(value),
                      }));
                  }}
                />
              </label>
            ))}
            <button
              type="button"
              disabled={!selectedBounds}
              onClick={() => {
                if (!selectedBounds) return;
                setKeyboardBounds({
                  fromX: selectedBounds.x,
                  fromY: selectedBounds.y,
                  toX: selectedBounds.x + selectedBounds.width - 1,
                  toY: selectedBounds.y + selectedBounds.height - 1,
                });
              }}
            >
              {t("ui.dismantle.keyboard.use-selected")}
            </button>
            <button type="submit">{t("ui.dismantle.keyboard.review")}</button>
          </form>
        )}
        {mode.tool !== "select" && (
          <div className="build-hint">
            <strong>{toolName(mode.tool)}</strong>
            <span>
              {mode.tool === "demolish" && mode.dismantleMode !== "single"
                ? t("ui.dismantle.drag")
                : toolDescription(mode.tool)}
            </span>
            {mode.tool === "belt" && (
              <button
                type="button"
                data-testid="belt-corner-order"
                aria-label={t("ui.build.corner.label")}
                aria-pressed={mode.beltCornerOrder === "vertical-first"}
                onClick={() => setMode((m) => ({
                  ...m,
                  beltCornerOrder: m.beltCornerOrder === "horizontal-first"
                    ? "vertical-first"
                    : "horizontal-first",
                }))}
              >
                {t(mode.beltCornerOrder === "horizontal-first"
                  ? "ui.build.corner.horizontal"
                  : "ui.build.corner.vertical")}
              </button>
            )}
            {mode.tool !== "demolish" && <button
              aria-label="Rotate build direction"
              onClick={() => setMode((m) => ({ ...m, direction: (m.direction + 1) % 4 }))}
            >
              <kbd>R</kbd> {["→", "↓", "←", "↑"][mode.direction]}
            </button>}
            <button
              aria-label="Cancel building"
              onClick={() => setTool("select")}
            >
              <kbd>Esc</kbd>
            </button>
          </div>
        )}
        {openToolGroup && (
          <button
            className="build-menu-scrim"
            aria-label="Close build submenu"
            onPointerDown={() => setOpenToolGroup(null)}
          />
        )}
        <nav className="build-bar" aria-label="Build tools">
          {BUILD_PALETTE.map((entry) => {
            if (entry.kind === "tool") {
              const tool = entry.tool;
              return (
                <button
                  key={tool}
                  className={
                    (mode.tool === tool ? "active " : "") +
                    (toolLocked(tool) ? "locked" : "")
                  }
                  aria-label={toolName(tool)}
                  aria-pressed={mode.tool === tool}
                  aria-disabled={toolLocked(tool)}
                  aria-keyshortcuts={tool === "demolish" ? "x" : undefined}
                  title={toolDescription(tool)}
                  onClick={() => {
                    setOpenToolGroup(null);
                    setTool(tool);
                  }}
                >
                  {toolTile(tool, TOOL_HOTKEYS[tool])}
                </button>
              );
            }

            const group = groupFor(entry.groupId);
            if (group.tools.every(toolHidden)) return null;
            const primary = groupPrimary(group.id);
            const open = openToolGroup === group.id;
            const groupActive = group.tools.includes(mode.tool) ||
              (group.id === "processing" && packMachineTools.includes(mode.tool)) ||
              (group.id === "storage" && packStorageTools.includes(mode.tool));
            return (
              <div className="build-group" key={group.id}>
                {open && (
                  <div
                    className="build-submenu"
                    role="menu"
                    aria-label={toolName(primary) + " related tools"}
                  >
                    {group.tools.filter((tool) => !toolHidden(tool)).map((tool) => {
                      const shortcut = buildContextShortcutForTool(group.id, tool);
                      return (
                        <button
                          key={tool}
                          role="menuitem"
                          className={
                            (mode.tool === tool ? "active " : "") +
                            (toolLocked(tool) ? "locked" : "")
                          }
                          aria-label={toolName(tool)}
                          aria-disabled={toolLocked(tool)}
                          aria-keyshortcuts={shortcut ?? undefined}
                          title={toolDescription(tool)}
                          onClick={() => chooseGroupTool(tool)}
                        >
                          {toolTile(tool, shortcut)}
                        </button>
                      );
                    })}
                    {group.id === "storage" && packStorageTools.map((tool) => (
                      <button
                        key={tool}
                        role="menuitem"
                        className={mode.tool === tool ? "active" : ""}
                        aria-label={toolName(tool)}
                        title={toolDescription(tool)}
                        onClick={() => chooseGroupTool(tool)}
                      >
                        {toolTile(tool, null)}
                      </button>
                    ))}
                    {group.id === "processing" && packMachineTools.map((tool) => (
                      <button
                        key={tool}
                        role="menuitem"
                        className={mode.tool === tool ? "active" : ""}
                        aria-label={toolName(tool)}
                        aria-disabled={toolLocked(tool)}
                        title={toolDescription(tool) || "Imported machine · new expedition content"}
                        onClick={() => chooseGroupTool(tool)}
                      >
                        {toolTile(tool, null)}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className={
                    (groupActive ? "active " : "") +
                    (toolLocked(primary) ? "locked " : "") +
                    "group-primary"
                  }
                  data-build-group={group.id}
                  aria-label={toolName(primary) + " group"}
                  aria-expanded={open}
                  aria-haspopup="menu"
                  aria-pressed={groupActive}
                  aria-disabled={toolLocked(primary)}
                  aria-keyshortcuts={group.shortcut}
                  title={toolDescription(primary) + " · Hold for related tools"}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse" && event.button !== 0) return;
                    startGroupPress(group.id);
                  }}
                  onPointerUp={cancelGroupPress}
                  onPointerCancel={cancelGroupPress}
                  onPointerLeave={cancelGroupPress}
                  onContextMenu={(event) => event.preventDefault()}
                  onClick={() => activateGroupPrimary(group.id)}
                >
                  {toolTile(primary, group.shortcut)}
                  <i className="group-marker" aria-hidden="true">▲</i>
                </button>
              </div>
            );
          })}
        </nav>
        {["pipe", "underground-liquid", "tank", "pump"].includes(mode.tool) && (
          <label>
            {t("ui.containment.profile")}
            <select
              aria-label={t("ui.containment.build-profile")}
              value={mode.containmentProfileId}
              onChange={(e) =>
                setMode((m) => ({ ...m, containmentProfileId: e.target.value }))
              }
            >
              {snapshot.liquidLogistics!.containmentProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {t(p.nameKey)} ·{" "}
                  {p.capabilities
                    .map((id) =>
                      t(
                        snapshot.containmentCapabilities.find(
                          (c) => c.id === id,
                        )!.nameKey,
                      ),
                    )
                    .join(", ") || t("ui.containment.none")}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="bottom-caption">
          <span>{t("ui.hud.caption")}</span>
          <span>{t("ui.hud.keys")}</span>
        </div>
      </div>
      {returnPrompt && (
        <div className="menu-return-backdrop">
          <section
            className="menu-return-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-return-title"
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setReturnPrompt(false);
              }
            }}
          >
            <IndustrialPanelFrame
              kind="expedition"
              className="uy-confirmation-board"
              bodyClassName="uy-confirmation-body"
              titleId="menu-return-title"
              clampLabel="CONFIRMATION · MENU"
              hideReadingTools
              title={t("ui.menu-return.title")}
              subtitle={t("ui.menu-return.subtitle")}
              onClose={() => setReturnPrompt(false)}
            >
              <p><strong>{t("ui.menu-return.question")}</strong></p>
            <p>
              {t("ui.menu-return.body")}
            </p>
            <div className="menu-return-actions">
              <button className="menu-primary" onClick={saveAndReturnToMenu}>
                {t("ui.menu-return.save")}
              </button>
              <button className="menu-danger" onClick={discardAndReturnToMenu}>
                {t("ui.menu-return.discard")}
              </button>
              <button className="menu-secondary" onClick={() => setReturnPrompt(false)}>
                {t("ui.menu-return.stay")}
              </button>
            </div>
            </IndustrialPanelFrame>
          </section>
        </div>
      )}
      {mode.dismantleReview && (
        <div className="dismantle-review-backdrop">
          <section
            className="dismantle-review"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dismantle-review-title"
            aria-describedby="dismantle-review-summary"
            tabIndex={-1}
            ref={dismantleDialog}
            data-testid="dismantle-review"
            onContextMenu={(event) => {
              event.preventDefault();
              cancelAreaReview();
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                cancelAreaReview();
              } else if (event.key === "Enter" && event.target === event.currentTarget && mode.dismantleReview?.canConfirm) {
                event.preventDefault();
                event.stopPropagation();
                confirmAreaReview();
              } else if (event.key === "Tab") {
                const focusable = event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])");
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && (document.activeElement === first || event.target === event.currentTarget)) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }
            }}
          >
            <IndustrialPanelFrame
              kind="inspect"
              className="uy-dismantle-board"
              bodyClassName="uy-dismantle-board-body"
              titleId="dismantle-review-title"
              headerEyebrow={t("ui.dismantle.review.eyebrow")}
              clampLabel="DISMANTLE · REVIEW"
              headerVariant="crimson"
              hideReadingTools
              title={t("ui.dismantle.review.title")}
              subtitle={t("ui.dismantle.review.subtitle")}
              onClose={cancelAreaReview}
            >
            <p id="dismantle-review-summary">
              {mode.dismantleReview.invalidAnchorReason
                ? t("ui.dismantle.review.invalid-anchor", { reason: dismantleReasonLabel(mode.dismantleReview.invalidAnchorReason) })
                : t("ui.dismantle.review.selection", {
                    x: mode.dismantleReview.area?.x ?? 0,
                    y: mode.dismantleReview.area?.y ?? 0,
                    width: mode.dismantleReview.area?.width ?? 0,
                    height: mode.dismantleReview.area?.height ?? 0,
                  })}
            </p>
            <dl className="dismantle-review-counts">
              <div><dt>{t("ui.dismantle.review.ready")}</dt><dd>{mode.dismantleReview.selectedCount}</dd></div>
              <div><dt>{t("ui.dismantle.review.blocked")}</dt><dd>{mode.dismantleReview.blockedCount}</dd></div>
              <div><dt>{t("ui.dismantle.review.ignored")}</dt><dd>{mode.dismantleReview.ignoredCount}</dd></div>
            </dl>
            <dl className="dismantle-review-refunds">
              <div><dt>{t("ui.dismantle.review.reclaimed")}</dt><dd>{mode.dismantleReview.reclaimedStructureMaterial}</dd></div>
              <div><dt>{t("ui.dismantle.review.cargo")}</dt><dd>{mode.dismantleReview.retrievedCargo}</dd></div>
              <div><dt>{t("ui.dismantle.review.net")}</dt><dd>{mode.dismantleReview.netBuildStockDelta >= 0 ? "+" : ""}{mode.dismantleReview.netBuildStockDelta}</dd></div>
            </dl>
            {(mode.dismantleReview.error || mode.dismantleReview.invalidAnchorReason) && (
              <p className="dismantle-review-error" role="alert">
                {mode.dismantleReview.error ?? mode.dismantleReview.invalidAnchorReason}
              </p>
            )}
            <ol className="dismantle-review-items" aria-label={t("ui.dismantle.review.items")}>
              {mode.dismantleReview.items.slice(0, 10).map((item, index) => (
                <li key={`${item.id}-${index}`} className={`status-${item.status}`}>
                  <strong>{t(`ui.dismantle.item.${item.status}`)}</strong>
                  {item.reason && <span>{dismantleReasonLabel(item.reason)}</span>}
                </li>
              ))}
              {mode.dismantleReview.items.length > 10 && (
                <li>{t("ui.dismantle.review.more", { count: mode.dismantleReview.items.length - 10 })}</li>
              )}
            </ol>
            <div className="dismantle-review-actions">
              <button type="button" className="secondary" onClick={cancelAreaReview}>
                {t("ui.dismantle.review.cancel")}
              </button>
              <button type="button" className="danger" disabled={!mode.dismantleReview.canConfirm} onClick={confirmAreaReview}>
                {t("ui.dismantle.review.confirm")}
              </button>
            </div>
            </IndustrialPanelFrame>
          </section>
        </div>
      )}
      {expandedSheet === "work-order" && factory && (
        <FactoryWorkOrderModal
          factory={factory}
          snapshot={snapshot}
          factoryOpen={factoryOpen}
          materialName={materialName}
          onToggleRoof={() => toggleFactory(factory.id)}
          onCommand={act}
          onSelectMachine={(id) => setMode((m) => ({ ...m, selected: id }))}
          onClose={() => setExpandedSheet(null)}
        />
      )}
      {expandedSheet === "terminal" && (
        <ExpandedTerminalModal
          snapshot={snapshot}
          terminalTitle={locationText("terminal")}
          terminalSubtitle={locationText("terminal-subtitle")}
          materialName={materialName}
          terminalQuantity={terminalQuantity}
          onCommand={act}
          onClose={() => setExpandedSheet(null)}
        />
      )}
      {expandedSheet === "notebook" && (
        <NotebookBinderModal
          snapshot={snapshot}
          initialFilter={knowledgeFilter}
          materialName={materialName}
          capabilityNames={capabilityNames}
          onClose={() => setExpandedSheet(null)}
        />
      )}
    </main>
  );
}

export default function GameClient() {
  return (
    <I18nextProvider i18n={i18n}>
      <GameClientInner />
    </I18nextProvider>
  );
}
