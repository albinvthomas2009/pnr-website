import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Eye,
  FileText,
  Layers,
  Maximize2,
  Move,
  RotateCcw,
  SplitSquareHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { TYPE_A1_PLAN, type VerificationStatus } from '../../three/lumina-models/floorPlans/typeA1Plan';
import { generateBlueprintSvg } from '../../three/lumina-models/floorPlans/generateBlueprintSvg';
import { validateFloorPlan } from '../../three/lumina-models/floorPlans/validateFloorPlan';

type ComparisonMode = 'side-by-side' | 'overlay';
type AuditFilter = 'all' | 'verified' | 'provisional';
type ManualInspectionStatus = 'requires-visual-inspection' | 'visually-verified' | 'discrepancy-noted';

interface PanZoomState {
  scale: number;
  x: number;
  y: number;
}

const DEFAULT_CAD_VIEW: PanZoomState = { scale: 1.48, x: -24, y: -4 };
const DEFAULT_SVG_VIEW: PanZoomState = { scale: 1, x: 0, y: 0 };

const STATUS_BADGE: Record<VerificationStatus, { label: string; classes: string }> = {
  'verified-from-drawing': {
    label: 'Verified from Drawing',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'verified-symbol-on-drawing': {
    label: 'Symbol Verified on CAD',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  'provisional-scaled-from-cad': {
    label: 'Provisional · Scaled from CAD',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  'provisional-assumption': {
    label: 'Provisional Assumption',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  'provisional-requires-verification': {
    label: 'Requires Verification',
    classes: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

function clampScale(s: number) {
  return Math.min(6, Math.max(0.5, Number(s.toFixed(2))));
}

interface InteractiveViewportProps {
  title: string;
  subtitle: string;
  badgeText: string;
  badgeVariant?: 'neutral' | 'verified' | 'dev';
  panZoom: PanZoomState;
  onChangePanZoom: React.Dispatch<React.SetStateAction<PanZoomState>>;
  defaultView: PanZoomState;
  testId: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

function InteractiveViewport({
  title,
  subtitle,
  badgeText,
  badgeVariant = 'neutral',
  panZoom,
  onChangePanZoom,
  defaultView,
  testId,
  headerExtra,
  children,
}: InteractiveViewportProps) {
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: panZoom.x,
      origY: panZoom.y,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    onChangePanZoom((prev) => ({
      ...prev,
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    }));
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    onChangePanZoom((prev) => ({ ...prev, scale: clampScale(prev.scale * factor) }));
  }

  const badgeCls =
    badgeVariant === 'verified'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : badgeVariant === 'dev'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <section className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium ${badgeCls}`}>
              {badgeText}
            </span>
          </div>
          <p className="truncate text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5">
          {headerExtra}
          <button
            type="button"
            onClick={() => onChangePanZoom((p) => ({ ...p, scale: clampScale(p.scale * 0.85) }))}
            aria-label={`Zoom out ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-xs text-slate-700">
            {Math.round(panZoom.scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onChangePanZoom((p) => ({ ...p, scale: clampScale(p.scale * 1.18) }))}
            aria-label={`Zoom in ${title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangePanZoom(defaultView)}
            aria-label={`Reset view ${title}`}
            className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      <div
        data-testid={testId}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className="relative h-[540px] w-full cursor-grab overflow-hidden bg-slate-950 select-none active:cursor-grabbing"
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            transform: `translate(${panZoom.x}px, ${panZoom.y}px) scale(${panZoom.scale})`,
            transformOrigin: 'center center',
            transition: dragRef.current.active ? 'none' : 'transform 120ms ease-out',
          }}
        >
          {children}
        </div>

        <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded border border-slate-700/80 bg-slate-900/85 px-2 py-1 text-[11px] text-slate-300">
          <Move className="h-3 w-3" />
          Drag to pan · Scroll to zoom
        </div>
      </div>
    </section>
  );
}

const DEFAULT_OVERLAY_VIEW: PanZoomState = { scale: 1.32, x: -12, y: 18 };
const DEFAULT_OVERLAY_OPACITY = 0.8;
const DEFAULT_OVERLAY_OFFSET_X = 7;
const DEFAULT_OVERLAY_OFFSET_Y = -28;
const DEFAULT_OVERLAY_SCALE_MATCH = 0.695;

export function TypeA1BlueprintValidation() {
  const [mode, setMode] = useState<ComparisonMode>('side-by-side');
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showDoorSwings, setShowDoorSwings] = useState(true);
  const [auditFilter, setAuditFilter] = useState<AuditFilter>('all');

  const [cadView, setCadView] = useState<PanZoomState>(DEFAULT_CAD_VIEW);
  const [svgView, setSvgView] = useState<PanZoomState>(DEFAULT_SVG_VIEW);

  // Overlay comparison transform parameters (starting estimates accounting for CAD margins; requires visual inspection)
  const [overlayView, setOverlayView] = useState<PanZoomState>(DEFAULT_OVERLAY_VIEW);
  const [overlayOpacity, setOverlayOpacity] = useState<number>(DEFAULT_OVERLAY_OPACITY);
  const [overlayOffsetX, setOverlayOffsetX] = useState<number>(DEFAULT_OVERLAY_OFFSET_X);
  const [overlayOffsetY, setOverlayOffsetY] = useState<number>(DEFAULT_OVERLAY_OFFSET_Y);
  const [overlayScaleMatch, setOverlayScaleMatch] = useState<number>(DEFAULT_OVERLAY_SCALE_MATCH);
  const [manualInspection, setManualInspection] = useState<Record<string, ManualInspectionStatus>>({});

  const blueprintSvg = useMemo(
    () =>
      generateBlueprintSvg(TYPE_A1_PLAN, {
        showGrid,
        showLabels,
        showDimensions,
        showDoorSwings,
        showTitleBlock: true,
        theme: 'blueprint-dark',
      }),
    [showGrid, showLabels, showDimensions, showDoorSwings]
  );

  const overlaySvg = useMemo(
    () =>
      generateBlueprintSvg(TYPE_A1_PLAN, {
        showGrid: false,
        showLabels,
        showDimensions: false,
        showDoorSwings,
        showTitleBlock: false,
        theme: 'overlay-vector',
      }),
    [showLabels, showDoorSwings]
  );

  const validationReport = useMemo(() => validateFloorPlan(TYPE_A1_PLAN), []);

  const drawingVisualVerifiedCount = useMemo(
    () =>
      validationReport.drawingComparisonChecks.filter(
        (chk) => manualInspection[chk.id] === 'visually-verified'
      ).length,
    [validationReport.drawingComparisonChecks, manualInspection]
  );

  function resetBothSideBySideViews() {
    setCadView(DEFAULT_CAD_VIEW);
    setSvgView(DEFAULT_SVG_VIEW);
  }

  function resetOverlayAlignment() {
    setOverlayView(DEFAULT_OVERLAY_VIEW);
    setOverlayOpacity(DEFAULT_OVERLAY_OPACITY);
    setOverlayOffsetX(DEFAULT_OVERLAY_OFFSET_X);
    setOverlayOffsetY(DEFAULT_OVERLAY_OFFSET_Y);
    setOverlayScaleMatch(DEFAULT_OVERLAY_SCALE_MATCH);
  }

  const filteredChecklist = useMemo(() => {
    if (auditFilter === 'all') return TYPE_A1_PLAN.verificationChecklist;
    if (auditFilter === 'verified') {
      return TYPE_A1_PLAN.verificationChecklist.filter(
        (item) => item.status === 'verified-from-drawing' || item.status === 'verified-symbol-on-drawing'
      );
    }
    return TYPE_A1_PLAN.verificationChecklist.filter(
      (item) =>
        item.status === 'provisional-assumption' ||
        item.status === 'provisional-scaled-from-cad' ||
        item.status === 'provisional-requires-verification'
    );
  }, [auditFilter]);

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Developer Top Banner */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-4 px-5 py-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                Developer Validation Console
              </span>
              <span className="text-xs text-slate-500">
                Isolated Blueprint QA · Live customer site unaffected
              </span>
            </div>
            <h1 className="mt-1 text-lg font-bold text-slate-900">
              THE LUMINA — Type A(1) Architectural Blueprint Validation
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setMode('side-by-side')}
                aria-pressed={mode === 'side-by-side'}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                  mode === 'side-by-side'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <SplitSquareHorizontal className="h-3.5 w-3.5" />
                Side-by-Side
              </button>
              <button
                type="button"
                onClick={() => setMode('overlay')}
                aria-pressed={mode === 'overlay'}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                  mode === 'overlay'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Overlay Comparison
              </button>
            </div>

            {mode === 'side-by-side' && (
              <button
                type="button"
                onClick={resetBothSideBySideViews}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Both Views
              </button>
            )}

            <a
              href={TYPE_A1_PLAN.metadata.architecturalDrawingPdf}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5" />
              Source PDF
            </a>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Return to Live App
            </a>
          </div>
        </div>

        {/* SVG Display Controls Bar */}
        <div className="border-t border-slate-200 bg-slate-50/80 px-5 py-2">
          <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-700">SVG Layers:</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="rounded border-slate-300"
                />
                100cm Grid
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
                <input
                  type="checkbox"
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Room Labels
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
                <input
                  type="checkbox"
                  checked={showDimensions}
                  onChange={(e) => setShowDimensions(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Dimensions
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-700">
                <input
                  type="checkbox"
                  checked={showDoorSwings}
                  onChange={(e) => setShowDoorSwings(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Door Swings
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-amber-800">
                <Compass className="h-3.5 w-3.5" />
                PDF Compass Note: Drawing Top = True East (90° rotated from Plan-North)
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium ${
                  validationReport.isValid
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-rose-300 bg-rose-50 text-rose-800'
                }`}
              >
                {validationReport.isValid ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                Cat A · Internal Geometry: {validationReport.passedCount}/{validationReport.checks.length} Passed
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium ${
                  drawingVisualVerifiedCount === validationReport.drawingComparisonChecks.length
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-amber-300 bg-amber-50 text-amber-800'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Cat B · CAD Visual Match: {drawingVisualVerifiedCount}/{validationReport.drawingComparisonChecks.length} Visually Checked
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-6 p-5">
        {/* Visual Comparison Workspace */}
        {mode === 'side-by-side' ? (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* LEFT: Original Architectural CAD Drawing */}
            <InteractiveViewport
              title="Original PNR Type A Architectural Drawing"
              subtitle="Source: /assets/lumina/plans/renders/type_a_floors_4_to_12.png (2105 × 1488 px · Original Aspect Preserved)"
              badgeText="Authoritative Source"
              badgeVariant="verified"
              panZoom={cadView}
              onChangePanZoom={setCadView}
              defaultView={DEFAULT_CAD_VIEW}
              testId="cad-source-viewport"
            >
              <img
                src={TYPE_A1_PLAN.metadata.architecturalDrawingPng}
                alt="Original PNR Homes Type A 3-BHK architectural drawing"
                draggable={false}
                className="max-h-full max-w-full bg-white object-contain"
              />
            </InteractiveViewport>

            {/* RIGHT: Coordinate SVG Blueprint Generated Live from TYPE_A1_PLAN */}
            <InteractiveViewport
              title="Coordinate SVG Blueprint (TYPE_A1_PLAN)"
              subtitle="Generated dynamically from src/three/lumina-models/floorPlans/typeA1Plan.ts (1 SVG unit = 1 cm)"
              badgeText="Vector Data Preview"
              badgeVariant="dev"
              panZoom={svgView}
              onChangePanZoom={setSvgView}
              defaultView={DEFAULT_SVG_VIEW}
              testId="svg-blueprint-viewport"
            >
              <div
                className="h-full w-full"
                dangerouslySetInnerHTML={{ __html: blueprintSvg }}
              />
            </InteractiveViewport>
          </div>
        ) : (
          /* OVERLAY COMPARISON MODE */
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs shadow-sm">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-sky-600" />
                <span className="font-semibold text-slate-800">SVG Overlay Opacity:</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  aria-label="SVG overlay opacity"
                />
                <span className="w-10 font-mono">{Math.round(overlayOpacity * 100)}%</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Fine Align X:</span>
                <input
                  type="range"
                  min={-120}
                  max={120}
                  step={1}
                  value={overlayOffsetX}
                  onChange={(e) => setOverlayOffsetX(Number(e.target.value))}
                  aria-label="Overlay X alignment offset"
                />
                <span className="w-10 font-mono">{overlayOffsetX}px</span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Fine Align Y:</span>
                <input
                  type="range"
                  min={-120}
                  max={120}
                  step={1}
                  value={overlayOffsetY}
                  onChange={(e) => setOverlayOffsetY(Number(e.target.value))}
                  aria-label="Overlay Y alignment offset"
                />
                <span className="w-10 font-mono">{overlayOffsetY}px</span>
              </div>

              <div className="flex items-center gap-2">
                <Maximize2 className="h-3.5 w-3.5 text-slate-600" />
                <span className="font-semibold text-slate-700">Scale Match:</span>
                <input
                  type="range"
                  min={0.5}
                  max={1.1}
                  step={0.005}
                  value={overlayScaleMatch}
                  onChange={(e) => setOverlayScaleMatch(Number(e.target.value))}
                  aria-label="Overlay scale match"
                />
                <span className="w-12 font-mono">{overlayScaleMatch.toFixed(3)}</span>
              </div>

              <button
                type="button"
                onClick={resetOverlayAlignment}
                className="ml-auto inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Overlay Alignment
              </button>
            </div>

            <InteractiveViewport
              title="Overlay Registration Inspection (CAD Drawing + Vector SVG)"
              subtitle="Use opacity, scale, and X/Y controls to inspect SVG walls over /assets/lumina/plans/renders/type_a_floors_4_to_12.png (margins preserved)"
              badgeText={
                drawingVisualVerifiedCount === validationReport.drawingComparisonChecks.length
                  ? 'Visually Verified'
                  : 'Requires Visual Inspection'
              }
              badgeVariant={
                drawingVisualVerifiedCount === validationReport.drawingComparisonChecks.length
                  ? 'verified'
                  : 'dev'
              }
              panZoom={overlayView}
              onChangePanZoom={setOverlayView}
              defaultView={DEFAULT_OVERLAY_VIEW}
              testId="overlay-comparison-viewport"
            >
              {/* Fixed 2105:1488 CAD stage (736x520) keeps aspect ratios & margin offsets consistent across viewports */}
              <div className="relative h-[520px] w-[736px] shrink-0 bg-white">
                <img
                  src={TYPE_A1_PLAN.metadata.architecturalDrawingPng}
                  alt="Original CAD underlay"
                  draggable={false}
                  className="h-full w-full object-contain"
                />
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  style={{
                    opacity: overlayOpacity,
                    transform: `translate(${overlayOffsetX}px, ${overlayOffsetY}px) scale(${overlayScaleMatch})`,
                  }}
                >
                  <div
                    className="h-[520px] w-[520px] shrink-0"
                    dangerouslySetInnerHTML={{ __html: overlaySvg }}
                  />
                </div>
              </div>
            </InteractiveViewport>
          </div>
        )}

        {/* Validation Engine: Separated Category A (Automated) vs Category B (Visual Inspection Required) */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* Category A: Internal Geometry Checks */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm xl:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Category A · Automated Internal Coordinate &amp; Geometry Checks
                </h2>
                <p className="text-xs text-slate-500">
                  Automated checks over TypeScript coordinate data only (polygons, Rect2D bounds overlap, continuity, openings, unit math, and schema tags). Does not prove CAD image alignment.
                </p>
              </div>
              <span className="rounded bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                {validationReport.passedCount} / {validationReport.checks.length} Passed ·{' '}
                {validationReport.errorCount} Errors
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {validationReport.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`rounded-md border p-3 ${
                    chk.passed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-rose-300 bg-rose-50/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {chk.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <h3 className="text-sm font-semibold text-slate-900">{chk.title}</h3>
                    </div>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
                      {chk.category}
                    </span>
                  </div>
                  <p className="mt-1.5 pl-6 text-xs text-slate-700">{chk.details}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Category B: Architectural Drawing Comparison (Manual Visual Inspection) */}
          <section className="rounded-lg border border-amber-200 bg-white p-5 shadow-sm xl:col-span-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Category B · Architectural Drawing Comparison
                </h2>
                <p className="text-xs text-slate-500">
                  Requires human visual comparison in Side-by-Side &amp; Overlay modes; never auto-passed from internal coordinate checks.
                </p>
              </div>
              <span className="rounded bg-amber-50 px-2.5 py-1 font-mono text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                {drawingVisualVerifiedCount} / {validationReport.drawingComparisonChecks.length} Inspected
              </span>
            </div>

            <div className="space-y-3">
              {validationReport.drawingComparisonChecks.map((item) => {
                const currentStatus: ManualInspectionStatus =
                  manualInspection[item.id] ?? item.status;
                const isVerified = currentStatus === 'visually-verified';
                const isDiscrepancy = currentStatus === 'discrepancy-noted';
                return (
                  <div
                    key={item.id}
                    className={`rounded-md border p-3 text-xs ${
                      isVerified
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : isDiscrepancy
                          ? 'border-rose-300 bg-rose-50/50'
                          : 'border-amber-200 bg-amber-50/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          isVerified
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                            : isDiscrepancy
                              ? 'border-rose-300 bg-rose-100 text-rose-800'
                              : 'border-amber-300 bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isVerified
                          ? 'Visually Verified'
                          : isDiscrepancy
                            ? 'Discrepancy Noted'
                            : 'Requires Visual Inspection'}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{item.description}</p>
                    <p className="mt-1 text-[11px] text-slate-500">{item.inspectionGuidance}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setManualInspection((prev) => ({
                            ...prev,
                            [item.id]: 'visually-verified',
                          }))
                        }
                        className={`rounded border px-2 py-1 text-[11px] font-medium ${
                          isVerified
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-emerald-50'
                        }`}
                      >
                        Mark Visually Verified
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setManualInspection((prev) => ({
                            ...prev,
                            [item.id]: 'discrepancy-noted',
                          }))
                        }
                        className={`rounded border px-2 py-1 text-[11px] font-medium ${
                          isDiscrepancy
                            ? 'border-rose-600 bg-rose-600 text-white'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-rose-50'
                        }`}
                      >
                        Flag Discrepancy
                      </button>
                      {currentStatus !== 'requires-visual-inspection' && (
                        <button
                          type="button"
                          onClick={() =>
                            setManualInspection((prev) => ({
                              ...prev,
                              [item.id]: 'requires-visual-inspection',
                            }))
                          }
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-50"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Honest Verification Classification Audit + 15-Space Breakdown */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Verification Classification Audit */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Verification Classification Audit
                </h2>
                <p className="text-xs text-slate-500">
                  Separates PDF-printed facts from CAD-scaled placement &amp; modelling assumptions
                </p>
              </div>
              <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5 text-xs">
                {(['all', 'verified', 'provisional'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setAuditFilter(f)}
                    className={`rounded px-2 py-1 capitalize ${
                      auditFilter === f ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
              {filteredChecklist.map((item) => {
                const badge = STATUS_BADGE[item.status];
                return (
                  <div
                    key={item.item}
                    className="rounded-md border border-slate-200 bg-slate-50/50 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-slate-900">{item.item}</span>
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-700">
                      {item.currentValue} · <span className="text-slate-500">{item.location}</span>
                    </div>
                    <p className="mt-1 text-slate-600">{item.notes}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 15 Spaces Inventory Table */}
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  All 15 Spaces · Coordinates, Areas &amp; Verification Status
                </h2>
                <p className="text-xs text-slate-500">
                  Certified Exclusive Balcony (53 sq. ft.) reflects Balcony 1 only. Ceiling height (280 cm) and X/Y placement remain provisional.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-600">
                    <th className="px-2.5 py-2">#</th>
                    <th className="px-2.5 py-2">Space</th>
                    <th className="px-2.5 py-2">Dimensions (cm)</th>
                    <th className="px-2.5 py-2">Area</th>
                    <th className="px-2.5 py-2">Coords [X, Y] (cm)</th>
                    <th className="px-2.5 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {TYPE_A1_PLAN.rooms.map((room) => {
                    const badge = STATUS_BADGE[room.status];
                    return (
                      <tr key={room.id} className="hover:bg-slate-50">
                        <td className="px-2.5 py-2 font-mono font-semibold text-slate-500">
                          {room.number}
                        </td>
                        <td className="px-2.5 py-2 font-medium text-slate-900">
                          {room.name}
                          {room.featureClassification === 'provisional-exterior-projection' && (
                            <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[10px] font-medium text-amber-800">
                              Exterior Projection
                            </span>
                          )}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-slate-800">
                          {room.dimensions.widthCm} × {room.dimensions.lengthCm}
                        </td>
                        <td className="px-2.5 py-2 text-slate-600">
                          {room.dimensions.areaSqM.toFixed(2)} m² ({room.dimensions.areaSqFt.toFixed(1)} ft²)
                        </td>
                        <td className="px-2.5 py-2 font-mono text-[11px] text-slate-500">
                          ({room.bounds.x}, {room.bounds.y})
                        </td>
                        <td className="px-2.5 py-2">
                          <span
                            className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.classes}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
export default TypeA1BlueprintValidation;
