import React, { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Grid,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  evaluateTwoRayAtDistance,
  findInterferenceExtrema,
  formatDistance,
  getCharacteristicDistances,
  ManualPoint,
  PaperTheme,
  ScaleMode,
  TwoRayParams,
} from '../physics/twoRayModel';

interface GraphPaperPlotProps {
  params: TwoRayParams;
  scaleMode: ScaleMode;
  onScaleModeChange: (mode: ScaleMode) => void;
  paperTheme: PaperTheme;
  onPaperThemeChange: (theme: PaperTheme) => void;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  yStep: number;
  probeD: number;
  onProbeDChange: (d: number) => void;
  manualPoints: ManualPoint[];
  onAddManualPoint: (d: number, prDbm: number) => void;
  onRemoveManualPoint: (id: string) => void;
  onClearManualPoints: () => void;
  showExactCurve: boolean;
  onToggleExactCurve: () => void;
  showApproxCurve: boolean;
  showFsplCurve: boolean;
  showExtrema: boolean;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  onExportSvg: () => void;
}

const PAPER_PALETTES: Record<
  PaperTheme,
  {
    bg: string;
    border: string;
    minor: string;
    mid: string;
    major: string;
    axisText: string;
    stampBg: string;
  }
> = {
  cyan: {
    bg: '#FFFFFF',
    border: '#7DD3FC',
    minor: '#E0F2FE',
    mid: '#BAE6FD',
    major: '#38BDF8',
    axisText: '#0369A1',
    stampBg: '#F0F9FF',
  },
  green: {
    bg: '#FCFFFD',
    border: '#6EE7B7',
    minor: '#ECFDF5',
    mid: '#A7F3D0',
    major: '#34D399',
    axisText: '#047857',
    stampBg: '#ECFDF5',
  },
  graphite: {
    bg: '#FFFFFF',
    border: '#94A3B8',
    minor: '#F1F5F9',
    mid: '#E2E8F0',
    major: '#94A3B8',
    axisText: '#334155',
    stampBg: '#F8FAFC',
  },
};

export const GraphPaperPlot: React.FC<GraphPaperPlotProps> = ({
  params,
  scaleMode,
  onScaleModeChange,
  paperTheme,
  onPaperThemeChange,
  xMin,
  xMax,
  yMin,
  yMax,
  yStep,
  probeD,
  onProbeDChange,
  manualPoints,
  onAddManualPoint,
  onRemoveManualPoint,
  onClearManualPoints,
  showExactCurve,
  onToggleExactCurve,
  showApproxCurve,
  showFsplCurve,
  showExtrema,
  svgRef: externalSvgRef,
  onExportSvg,
}) => {
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const svgRef = externalSvgRef ?? internalSvgRef;

  const [interactionMode, setInteractionMode] = useState<'probe' | 'manual'>('probe');
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [hoverCoord, setHoverCoord] = useState<{ d: number; prDbm: number; xPx: number; yPx: number } | null>(null);

  const palette = PAPER_PALETTES[paperTheme];
  const charDist = useMemo(() => getCharacteristicDistances(params), [params]);

  // Fixed high-res SVG coordinate space for crisp engineering grid
  const W = 980;
  const H = 560;
  const PAD = { top: 28, right: 32, bottom: 58, left: 74 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const safeXMin = Math.max(scaleMode === 'log' ? Math.max(xMin, 0.1) : Math.max(xMin, 0.1), 0.1);
  const safeXMax = Math.max(xMax, safeXMin + 1);
  const safeYMin = Math.min(yMin, yMax - 10);
  const safeYMax = Math.max(yMax, safeYMin + 10);

  const xToPx = (d: number): number => {
    if (scaleMode === 'log') {
      const logMin = Math.log10(safeXMin);
      const logMax = Math.log10(safeXMax);
      const val = Math.log10(Math.max(d, safeXMin));
      return PAD.left + ((val - logMin) / (logMax - logMin)) * plotW;
    }
    return PAD.left + ((d - safeXMin) / (safeXMax - safeXMin)) * plotW;
  };

  const pxToX = (px: number): number => {
    const t = Math.max(0, Math.min(1, (px - PAD.left) / plotW));
    if (scaleMode === 'log') {
      const logMin = Math.log10(safeXMin);
      const logMax = Math.log10(safeXMax);
      return Math.pow(10, logMin + t * (logMax - logMin));
    }
    return safeXMin + t * (safeXMax - safeXMin);
  };

  const yToPx = (dbm: number): number => {
    const clamped = Math.max(safeYMin - 40, Math.min(safeYMax + 40, dbm));
    return PAD.top + ((safeYMax - clamped) / (safeYMax - safeYMin)) * plotH;
  };

  const pxToY = (py: number): number => {
    const t = Math.max(0, Math.min(1, (py - PAD.top) / plotH));
    return safeYMax - t * (safeYMax - safeYMin);
  };

  // Compute grid lines (major + minor)
  const xGrid = useMemo(() => {
    const majors: { val: number; px: number; label: string }[] = [];
    const minors: { val: number; px: number }[] = [];

    if (scaleMode === 'log') {
      const minExp = Math.floor(Math.log10(safeXMin));
      const maxExp = Math.ceil(Math.log10(safeXMax));
      for (let exp = minExp; exp <= maxExp; exp++) {
        const base = Math.pow(10, exp);
        for (let mult = 1; mult <= 9; mult++) {
          const val = mult * base;
          if (val < safeXMin * 0.999 || val > safeXMax * 1.001) continue;
          const px = xToPx(val);
          if (mult === 1) {
            majors.push({ val, px, label: formatDistance(val) });
          } else {
            minors.push({ val, px });
          }
        }
      }
      // Also label start/end if not exact decade
      if (majors.length < 2) {
        majors.push({ val: safeXMin, px: xToPx(safeXMin), label: formatDistance(safeXMin) });
        majors.push({ val: safeXMax, px: xToPx(safeXMax), label: formatDistance(safeXMax) });
      }
    } else {
      const span = safeXMax - safeXMin;
      const rawStep = span / 8;
      const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
      const norm = rawStep / mag;
      const niceStep =
        norm <= 1.2 ? 1 * mag : norm <= 2.5 ? 2 * mag : norm <= 5 ? 5 * mag : 10 * mag;

      const start = Math.ceil(safeXMin / niceStep) * niceStep;
      const minorStep = niceStep / 5;

      for (let v = Math.ceil(safeXMin / minorStep) * minorStep; v <= safeXMax + 1e-6; v += minorStep) {
        const px = xToPx(v);
        const isMajor = Math.abs(Math.round(v / niceStep) * niceStep - v) < minorStep * 0.1;
        if (isMajor) {
          majors.push({ val: v, px, label: formatDistance(v) });
        } else {
          minors.push({ val: v, px });
        }
      }
      if (start > safeXMax) {
        majors.push({ val: safeXMin, px: xToPx(safeXMin), label: formatDistance(safeXMin) });
      }
    }

    return { majors, minors, linearMajorStep: scaleMode === 'linear' ? (majors[1]?.val ?? safeXMax) - (majors[0]?.val ?? safeXMin) : 0 };
  }, [scaleMode, safeXMin, safeXMax]);

  const yGrid = useMemo(() => {
    const majors: { val: number; px: number }[] = [];
    const minors: { val: number; px: number }[] = [];
    const step = Math.max(yStep, 2);
    const minorStep = step / 5;

    const startMinor = Math.ceil(safeYMin / minorStep) * minorStep;
    for (let v = startMinor; v <= safeYMax + 1e-6; v += minorStep) {
      const px = yToPx(v);
      const isMajor = Math.abs(Math.round(v / step) * step - v) < 1e-4;
      if (isMajor) {
        majors.push({ val: Math.round(v * 100) / 100, px });
      } else {
        minors.push({ val: Math.round(v * 100) / 100, px });
      }
    }
    return { majors, minors, minorStep };
  }, [safeYMin, safeYMax, yStep]);

  // Sample curves densely (850 points) so deep nulls are sharp & accurate
  const curves = useMemo(() => {
    const N = 850;
    const exactPts: string[] = [];
    const approxPts: string[] = [];
    const fsplPts: string[] = [];

    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const d =
        scaleMode === 'log'
          ? Math.pow(10, Math.log10(safeXMin) + t * (Math.log10(safeXMax) - Math.log10(safeXMin)))
          : safeXMin + t * (safeXMax - safeXMin);
      const s = evaluateTwoRayAtDistance(d, params);
      const x = xToPx(d);
      exactPts.push(`${x.toFixed(2)},${yToPx(s.prExactDbm).toFixed(2)}`);
      approxPts.push(`${x.toFixed(2)},${yToPx(s.prApproxDbm).toFixed(2)}`);
      fsplPts.push(`${x.toFixed(2)},${yToPx(s.prFsplDbm).toFixed(2)}`);
    }

    return {
      exactPath: `M ${exactPts.join(' L ')}`,
      approxPath: `M ${approxPts.join(' L ')}`,
      fsplPath: `M ${fsplPts.join(' L ')}`,
    };
  }, [params, scaleMode, safeXMin, safeXMax, safeYMin, safeYMax]);

  const extrema = useMemo(() => {
    if (!showExtrema) return [];
    return findInterferenceExtrema(params, safeXMin, safeXMax).slice(0, 24);
  }, [params, safeXMin, safeXMax, showExtrema]);

  const probeSample = useMemo(
    () => evaluateTwoRayAtDistance(probeD, params),
    [probeD, params]
  );

  // Sorted manual polyline + RMSE vs exact model
  const sortedManual = useMemo(
    () => [...manualPoints].sort((a, b) => a.d - b.d),
    [manualPoints]
  );

  const manualStats = useMemo(() => {
    if (sortedManual.length === 0) return null;
    let sumSq = 0;
    for (const pt of sortedManual) {
      const exact = evaluateTwoRayAtDistance(pt.d, params).prExactDbm;
      const diff = pt.prDbm - exact;
      sumSq += diff * diff;
    }
    const rmse = Math.sqrt(sumSq / sortedManual.length);
    return { count: sortedManual.length, rmse };
  }, [sortedManual, params]);

  const getSvgCoordsFromEvent = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const xPx = ((e.clientX - rect.left) / rect.width) * W;
    const yPx = ((e.clientY - rect.top) / rect.height) * H;
    if (xPx < PAD.left || xPx > W - PAD.right || yPx < PAD.top || yPx > H - PAD.bottom) {
      return null;
    }
    let d = pxToX(xPx);
    let prDbm = pxToY(yPx);

    if (interactionMode === 'manual' && snapToGrid) {
      // Snap Y to minor grid step
      const yMinor = Math.max(yStep / 5, 0.5);
      prDbm = Math.round(prDbm / yMinor) * yMinor;
      if (scaleMode === 'log') {
        // Snap to minor log ticks (1, 1.5, 2, 2.5, 3, ..., 9)
        const exp = Math.floor(Math.log10(d));
        const base = Math.pow(10, exp);
        const mantissa = d / base;
        const snappedMantissa = Math.round(mantissa * 2) / 2;
        d = Math.max(safeXMin, Math.min(safeXMax, snappedMantissa * base));
      } else {
        const linStep = xGrid.linearMajorStep > 0 ? xGrid.linearMajorStep / 5 : (safeXMax - safeXMin) / 40;
        d = Math.max(safeXMin, Math.min(safeXMax, Math.round(d / linStep) * linStep));
      }
    }

    return {
      d,
      prDbm,
      xPx: xToPx(d),
      yPx: yToPx(prDbm),
    };
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getSvgCoordsFromEvent(e);
    setHoverCoord(coords);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getSvgCoordsFromEvent(e);
    if (!coords) return;
    if (interactionMode === 'manual') {
      onAddManualPoint(coords.d, Number(coords.prDbm.toFixed(2)));
    } else {
      onProbeDChange(Number(coords.d.toPrecision(4)));
    }
  };

  const crossoverInWindow =
    charDist.crossoverDc >= safeXMin && charDist.crossoverDc <= safeXMax;
  const probeInWindow = probeD >= safeXMin && probeD <= safeXMax;

  return (
    <section
      id="graph-paper"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Instrument Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Interactive Mode Switcher */}
          <div className="flex items-center p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => setInteractionMode('probe')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                interactionMode === 'probe'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              Inspect Probe
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode('manual')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                interactionMode === 'manual'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Manual Plot
            </button>
          </div>

          {/* Scale Switcher */}
          <div className="flex items-center p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => onScaleModeChange('log')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                scaleMode === 'log'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Log Distance
            </button>
            <button
              type="button"
              onClick={() => onScaleModeChange('linear')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                scaleMode === 'linear'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Linear Scale
            </button>
          </div>

          {/* Paper Ink Theme Switcher */}
          <div className="flex items-center p-0.5 bg-slate-200/80 rounded-md">
            {(['cyan', 'green', 'graphite'] as PaperTheme[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onPaperThemeChange(t)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded capitalize whitespace-nowrap shrink-0 transition-colors ${
                  paperTheme === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {interactionMode === 'manual' && (
            <>
              <button
                type="button"
                onClick={() => setSnapToGrid((s) => !s)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  snapToGrid
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                Snap {snapToGrid ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={onClearManualPoints}
                disabled={manualPoints.length === 0}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-300 bg-white text-slate-700 rounded-md hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear ({manualPoints.length})
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleExactCurve}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 transition-colors ${
              showExactCurve
                ? 'border-sky-600 bg-sky-50 text-sky-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showExactCurve ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {showExactCurve ? 'Exact Visible' : 'Exact Hidden'}
          </button>

          <button
            type="button"
            onClick={onExportSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white text-slate-800 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export SVG
          </button>
        </div>
      </div>

      {/* Mode Instruction & Live Telemetry Line (unboxed text with typographic separators) */}
      <div className="px-4 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          <span className="font-semibold text-slate-900">
            {interactionMode === 'manual'
              ? 'Manual Graph Mode: Click on the graph paper to plot points (click a point to remove).'
              : 'Probe Mode: Click on the graph paper to move the distance probe d.'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-700">
            Probe d = {formatDistance(probeD)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-sky-700 font-medium">
            Pr = {probeSample.prExactDbm.toFixed(2)} dBm
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums text-slate-600">
          {hoverCoord ? (
            <span>
              Cursor: d = {formatDistance(hoverCoord.d)} · Pr = {hoverCoord.prDbm.toFixed(1)} dBm
            </span>
          ) : (
            <span>
              Crossover dc = {formatDistance(charDist.crossoverDc)}
            </span>
          )}
          {manualStats && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-700 font-medium">
                Manual Points: {manualStats.count} · RMSE vs Exact: {manualStats.rmse.toFixed(2)} dB
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Engineering Graph Paper SVG */}
      <div className="p-3 bg-slate-100/70">
        <div className="relative bg-white border border-slate-300 rounded overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            onMouseMove={handleSvgMouseMove}
            onMouseLeave={() => setHoverCoord(null)}
            onClick={handleSvgClick}
            className="w-full h-auto block cursor-crosshair select-none"
            role="img"
            aria-label="Two-Ray Ground Reflection Model Engineering Graph Paper"
          >
            <defs>
              <clipPath id="two-ray-plot-clip">
                <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* Drafting Paper Background */}
            <rect x={0} y={0} width={W} height={H} fill={palette.bg} />

            {/* Plot Area Paper Backing */}
            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={plotH}
              fill={palette.bg}
            />

            {/* Minor Grid Lines (X & Y) */}
            <g>
              {xGrid.minors.map((line, idx) => (
                <line
                  key={`xm-${idx}`}
                  x1={line.px}
                  y1={PAD.top}
                  x2={line.px}
                  y2={H - PAD.bottom}
                  stroke={palette.minor}
                  strokeWidth={0.85}
                />
              ))}
              {yGrid.minors.map((line, idx) => (
                <line
                  key={`ym-${idx}`}
                  x1={PAD.left}
                  y1={line.px}
                  x2={W - PAD.right}
                  y2={line.px}
                  stroke={palette.minor}
                  strokeWidth={0.85}
                />
              ))}
            </g>

            {/* Major Grid Lines (X & Y) */}
            <g>
              {xGrid.majors.map((line, idx) => (
                <line
                  key={`xM-${idx}`}
                  x1={line.px}
                  y1={PAD.top}
                  x2={line.px}
                  y2={H - PAD.bottom}
                  stroke={palette.major}
                  strokeWidth={1.1}
                />
              ))}
              {yGrid.majors.map((line, idx) => (
                <line
                  key={`yM-${idx}`}
                  x1={PAD.left}
                  y1={line.px}
                  x2={W - PAD.right}
                  y2={line.px}
                  stroke={palette.major}
                  strokeWidth={1.1}
                />
              ))}
            </g>

            {/* Outer Plot Frame */}
            <rect
              x={PAD.left}
              y={PAD.top}
              width={plotW}
              height={plotH}
              fill="none"
              stroke={palette.axisText}
              strokeWidth={1.5}
            />

            {/* Clipped Curves & Markers */}
            <g clipPath="url(#two-ray-plot-clip)">
              {/* Crossover Distance Vertical Reference */}
              {crossoverInWindow && (
                <g>
                  <line
                    x1={xToPx(charDist.crossoverDc)}
                    y1={PAD.top}
                    x2={xToPx(charDist.crossoverDc)}
                    y2={H - PAD.bottom}
                    stroke="#64748B"
                    strokeWidth={1.25}
                    strokeDasharray="4 4"
                  />
                  <text
                    x={xToPx(charDist.crossoverDc) + 6}
                    y={PAD.top + 16}
                    fill="#334155"
                    fontSize={10.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                  >
                    dc = {formatDistance(charDist.crossoverDc)}
                  </text>
                </g>
              )}

              {/* Free-Space Path Loss (d^-2) Reference */}
              {showFsplCurve && (
                <path
                  d={curves.fsplPath}
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth={1.5}
                  strokeDasharray="6 4"
                  opacity={0.78}
                />
              )}

              {/* Asymptotic Two-Ray (d^-4) Slope Guide */}
              {showApproxCurve && (
                <path
                  d={curves.approxPath}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth={1.75}
                  strokeDasharray="3 3"
                  opacity={0.9}
                />
              )}

              {/* Exact Two-Ray Ground Reflection Curve */}
              {showExactCurve && (
                <path
                  d={curves.exactPath}
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
              )}

              {/* Constructive Peaks & Destructive Nulls */}
              {showExactCurve &&
                extrema.map((ex, i) => {
                  const cx = xToPx(ex.d);
                  const cy = yToPx(ex.prDbm);
                  if (cy < PAD.top - 10 || cy > H - PAD.bottom + 10) return null;
                  return (
                    <g key={`ext-${i}`}>
                      {ex.type === 'null' ? (
                        <circle
                          cx={cx}
                          cy={Math.min(cy, H - PAD.bottom - 4)}
                          r={3.5}
                          fill="#FFFFFF"
                          stroke="#DC2626"
                          strokeWidth={1.5}
                        />
                      ) : (
                        <rect
                          x={cx - 3}
                          y={cy - 3}
                          width={6}
                          height={6}
                          fill="#0284C7"
                          stroke="#FFFFFF"
                          strokeWidth={1}
                        />
                      )}
                    </g>
                  );
                })}

              {/* Manual Plotted Polyline & Points */}
              {sortedManual.length >= 2 && (
                <polyline
                  points={sortedManual
                    .map((p) => `${xToPx(p.d).toFixed(2)},${yToPx(p.prDbm).toFixed(2)}`)
                    .join(' ')}
                  fill="none"
                  stroke="#059669"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
              )}

              {sortedManual.map((pt, idx) => {
                const cx = xToPx(pt.d);
                const cy = yToPx(pt.prDbm);
                return (
                  <g
                    key={pt.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveManualPoint(pt.id);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={5.5}
                      fill="#059669"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                    <text
                      x={cx + 8}
                      y={cy - 6}
                      fill="#065F46"
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fontWeight={600}
                    >
                      M{idx + 1}
                    </text>
                  </g>
                );
              })}

              {/* Active Distance Probe Marker */}
              {probeInWindow && (
                <g>
                  <line
                    x1={xToPx(probeD)}
                    y1={PAD.top}
                    x2={xToPx(probeD)}
                    y2={H - PAD.bottom}
                    stroke="#0F172A"
                    strokeWidth={1}
                    strokeDasharray="2 3"
                    opacity={0.55}
                  />
                  {showExactCurve && (
                    <circle
                      cx={xToPx(probeD)}
                      cy={yToPx(probeSample.prExactDbm)}
                      r={5}
                      fill="#0F172A"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  )}
                </g>
              )}

              {/* Hover Crosshair */}
              {hoverCoord && (
                <g pointerEvents="none">
                  <line
                    x1={hoverCoord.xPx}
                    y1={PAD.top}
                    x2={hoverCoord.xPx}
                    y2={H - PAD.bottom}
                    stroke={interactionMode === 'manual' ? '#059669' : '#0284C7'}
                    strokeWidth={1}
                    opacity={0.6}
                  />
                  <line
                    x1={PAD.left}
                    y1={hoverCoord.yPx}
                    x2={W - PAD.right}
                    y2={hoverCoord.yPx}
                    stroke={interactionMode === 'manual' ? '#059669' : '#0284C7'}
                    strokeWidth={1}
                    opacity={0.6}
                  />
                  {interactionMode === 'manual' && (
                    <circle
                      cx={hoverCoord.xPx}
                      cy={hoverCoord.yPx}
                      r={4.5}
                      fill="none"
                      stroke="#059669"
                      strokeWidth={1.8}
                    />
                  )}
                </g>
              )}

              {/* Engineering Scale & Title Block Inside Bottom-Left / Top-Right of Graph Paper */}
              <g transform={`translate(${W - PAD.right - 252}, ${PAD.top + 10})`}>
                <rect
                  x={0}
                  y={0}
                  width={242}
                  height={78}
                  fill={palette.stampBg}
                  fillOpacity={0.94}
                  stroke={palette.border}
                  strokeWidth={1}
                  rx={2}
                />
                <text
                  x={10}
                  y={16}
                  fill={palette.axisText}
                  fontSize={10}
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight={600}
                >
                  SHEET SCALE & PARAMETERS
                </text>
                <line x1={8} y1={22} x2={234} y2={22} stroke={palette.border} strokeWidth={0.8} />
                <text x={10} y={36} fill="#334155" fontSize={10} fontFamily="IBM Plex Mono, monospace">
                  X-AXIS: {scaleMode === 'log' ? 'Log₁₀ Decade' : `${formatDistance(xGrid.linearMajorStep || 100)} / maj div`}
                </text>
                <text x={10} y={50} fill="#334155" fontSize={10} fontFamily="IBM Plex Mono, monospace">
                  Y-AXIS: {yStep} dBm / maj ({(yStep / 5).toFixed(1)} dBm / min)
                </text>
                <text x={10} y={64} fill="#334155" fontSize={10} fontFamily="IBM Plex Mono, monospace">
                  f={params.freqMHz}MHz · ht={params.ht}m · hr={params.hr}m
                </text>
              </g>
            </g>

            {/* X-Axis Tick Labels */}
            <g>
              {xGrid.majors.map((tick, idx) => (
                <g key={`xt-${idx}`}>
                  <line
                    x1={tick.px}
                    y1={H - PAD.bottom}
                    x2={tick.px}
                    y2={H - PAD.bottom + 5}
                    stroke={palette.axisText}
                    strokeWidth={1.2}
                  />
                  <text
                    x={tick.px}
                    y={H - PAD.bottom + 19}
                    textAnchor="middle"
                    fill={palette.axisText}
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}
              <text
                x={PAD.left + plotW / 2}
                y={H - 12}
                textAnchor="middle"
                fill="#0F172A"
                fontSize={12}
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight={600}
              >
                T-R Separation Distance d ({scaleMode === 'log' ? 'Logarithmic Scale' : 'Linear Scale'})
              </text>
            </g>

            {/* Y-Axis Tick Labels */}
            <g>
              {yGrid.majors.map((tick, idx) => (
                <g key={`yt-${idx}`}>
                  <line
                    x1={PAD.left - 5}
                    y1={tick.px}
                    x2={PAD.left}
                    y2={tick.px}
                    stroke={palette.axisText}
                    strokeWidth={1.2}
                  />
                  <text
                    x={PAD.left - 9}
                    y={tick.px + 4}
                    textAnchor="end"
                    fill={palette.axisText}
                    fontSize={11}
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {tick.val}
                  </text>
                </g>
              ))}
              <text
                x={20}
                y={PAD.top + plotH / 2}
                textAnchor="middle"
                fill="#0F172A"
                fontSize={12}
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight={600}
                transform={`rotate(-90 20 ${PAD.top + plotH / 2})`}
              >
                Received Power Pr (dBm)
              </text>
            </g>
          </svg>
        </div>

        {/* Clean Curve Legend Bar (Zero-Pill Rule: flat inline swatches & typographic text) */}
        <div className="mt-2.5 px-1 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-5">
            {showExactCurve && (
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="w-5 h-0.5 bg-sky-600 inline-block" />
                Exact Two-Ray Pr(d)
              </span>
            )}
            {showApproxCurve && (
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="w-5 border-t-2 border-dashed border-amber-600 inline-block" />
                Asymptotic d⁻⁴ (−40 dB/dec)
              </span>
            )}
            {showFsplCurve && (
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="w-5 border-t-2 border-dashed border-red-600 inline-block" />
                Free-Space Friis d⁻² (−20 dB/dec)
              </span>
            )}
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
              Manual Plotted Points ({manualPoints.length})
            </span>
            {showExtrema && showExactCurve && (
              <span className="inline-flex items-center gap-2 text-slate-600">
                <span className="w-2 h-2 rounded-full border border-red-600 bg-white inline-block" />
                Nulls (Δφ = 2nπ)
              </span>
            )}
          </div>

          {manualPoints.length > 0 && (
            <button
              type="button"
              onClick={onClearManualPoints}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Manual Points
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
