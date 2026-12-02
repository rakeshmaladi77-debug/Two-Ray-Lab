import React, { useMemo, useState } from 'react';
import {
  evaluateTwoRayAtDistance,
  formatDistance,
  getCharacteristicDistances,
  TwoRayParams,
} from '../physics/twoRayModel';

interface RayGeometryCanvasProps {
  params: TwoRayParams;
  probeD: number;
  xMin: number;
  xMax: number;
  onProbeDChange: (d: number) => void;
}

export const RayGeometryCanvas: React.FC<RayGeometryCanvasProps> = ({
  params,
  probeD,
  xMin,
  xMax,
  onProbeDChange,
}) => {
  const [trueScale, setTrueScale] = useState<boolean>(false);
  const [showVirtualImage, setShowVirtualImage] = useState<boolean>(true);

  const sample = useMemo(
    () => evaluateTwoRayAtDistance(probeD, params),
    [probeD, params]
  );
  const charDist = useMemo(() => getCharacteristicDistances(params), [params]);

  // SVG viewport dimensions for ray geometry
  const W = 680;
  const H = 300;
  const MARGIN = { left: 68, right: 48, top: 28, bottom: 30 };
  const drawW = W - MARGIN.left - MARGIN.right;

  // Ground line Y position depends on whether virtual image is drawn
  const groundY = showVirtualImage ? 198 : 244;
  const maxAboveGroundPx = groundY - MARGIN.top;
  const maxBelowGroundPx = H - MARGIN.bottom - groundY;

  const maxH = Math.max(params.ht, params.hr, 1);
  const horizScalePxPerM = drawW / Math.max(probeD, 1);

  let vertScalePxPerM: number;
  if (trueScale) {
    vertScalePxPerM = horizScalePxPerM;
  } else {
    // Fit ht above and below ground cleanly
    const availUp = maxAboveGroundPx * 0.85;
    const availDown = showVirtualImage ? maxBelowGroundPx * 0.85 : availUp;
    vertScalePxPerM = Math.min(availUp / maxH, availDown / maxH);
  }

  // Clamp pixel heights so 1:1 true scale never breaks SVG bounds
  const txX = MARGIN.left;
  const rxX = MARGIN.left + drawW;
  const txY = Math.max(MARGIN.top, groundY - params.ht * vertScalePxPerM);
  const rxY = Math.max(MARGIN.top, groundY - params.hr * vertScalePxPerM);
  const imgTxY = Math.min(H - MARGIN.bottom, groundY + params.ht * vertScalePxPerM);

  const bounceRatio = params.ht / Math.max(params.ht + params.hr, 0.001);
  const bounceX = txX + drawW * bounceRatio;

  const vhRatio = vertScalePxPerM / horizScalePxPerM;

  // Compute clean scale bar lengths
  const pickNiceMeters = (targetMeters: number): number => {
    const safe = Math.max(targetMeters, 0.1);
    const exp = Math.floor(Math.log10(safe));
    const base = Math.pow(10, exp);
    const norm = safe / base;
    if (norm < 1.5) return 1 * base;
    if (norm < 3.5) return 2 * base;
    if (norm < 7.5) return 5 * base;
    return 10 * base;
  };

  const horizBarMeters = pickNiceMeters(probeD * 0.2);
  const horizBarPx = horizBarMeters * horizScalePxPerM;

  // Phasor geometry (normalized to E_los = 1)
  const phasorCenter = 74;
  const phasorRadius = 46;
  const ratioRefToLos = sample.eReflectedMag / Math.max(sample.eDirectMag, 1e-12);
  // Total angle of reflected phasor relative to direct ray: angle(Gamma) - deltaPhi
  const gammaRad = (sample.gammaPhaseDeg * Math.PI) / 180;
  const refAngleRad = gammaRad - sample.deltaPhiRad;

  const pDirectEndX = phasorCenter + phasorRadius;
  const pDirectEndY = phasorCenter;

  const refVecLen = phasorRadius * Math.min(ratioRefToLos, 1);
  const pRefEndX = pDirectEndX + refVecLen * Math.cos(refAngleRad);
  const pRefEndY = pDirectEndY - refVecLen * Math.sin(refAngleRad);

  // Interference regime classification (text + icon, never hue-only)
  const relGain = sample.eTotalMag / Math.max(sample.eDirectMag, 1e-12);
  const interferenceState =
    relGain >= 1.35
      ? { label: '▲ Constructive', cls: 'text-sky-700' }
      : relGain <= 0.65
      ? { label: '▼ Destructive', cls: 'text-red-700' }
      : { label: '● Intermediate', cls: 'text-amber-700' };

  // Log slider mapping for smooth distance scrubbing across decades
  const safeMin = Math.max(xMin, 0.5);
  const safeMax = Math.max(xMax, safeMin + 1);
  const sliderVal =
    ((Math.log10(Math.max(probeD, safeMin)) - Math.log10(safeMin)) /
      (Math.log10(safeMax) - Math.log10(safeMin))) *
    1000;

  return (
    <section
      id="ray-geometry"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Header Bar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Direct &amp; Ground-Reflected Path Geometry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            d₁ = {sample.dLos.toFixed(3)} m · d₂ = {sample.dRef.toFixed(3)} m · Δd ={' '}
            {sample.deltaD < 0.01 ? sample.deltaD.toExponential(3) : sample.deltaD.toFixed(4)} m (
            {(sample.deltaD / charDist.wavelength).toFixed(2)} λ)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowVirtualImage((v) => !v)}
            className={`px-2.5 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap shrink-0 transition-colors ${
              showVirtualImage
                ? 'border-slate-800 bg-slate-800 text-white'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Image Method {showVirtualImage ? 'On' : 'Off'}
          </button>

          <div className="flex items-center p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => setTrueScale(false)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                !trueScale
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Scaled Fit ({vhRatio.toFixed(1)}:1)
            </button>
            <button
              type="button"
              onClick={() => setTrueScale(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                trueScale
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1:1 True Scale
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Ray Diagram + Phasor Wheel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Ray Diagram (8 cols) */}
        <div className="lg:col-span-9 p-3 bg-slate-50/40">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto block bg-white border border-slate-200 rounded"
            role="img"
            aria-label="Direct and ground-reflected ray geometry"
          >
            {/* Subtle background drafting grid */}
            <defs>
              <pattern id="geo-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path
                  d="M 20 0 L 0 0 0 20"
                  fill="none"
                  stroke="#F1F5F9"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#geo-grid)" />

            {/* Sub-ground hatch region */}
            <rect
              x={0}
              y={groundY}
              width={W}
              height={H - groundY}
              fill="#F8FAFC"
              opacity={0.85}
            />

            {/* Ground Plane Line */}
            <line
              x1={16}
              y1={groundY}
              x2={W - 16}
              y2={groundY}
              stroke="#334155"
              strokeWidth={2}
            />
            <text
              x={W - 22}
              y={groundY + 14}
              textAnchor="end"
              fill="#475569"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
            >
              GROUND PLANE (Γ = {sample.gammaRe.toFixed(2)})
            </text>

            {/* Virtual Image Ray & Mast (Method of Images) */}
            {showVirtualImage && (
              <g>
                <line
                  x1={txX}
                  y1={groundY}
                  x2={txX}
                  y2={imgTxY}
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                />
                <circle
                  cx={txX}
                  cy={imgTxY}
                  r={4}
                  fill="#FFFFFF"
                  stroke="#64748B"
                  strokeWidth={1.5}
                />
                <line
                  x1={txX}
                  y1={imgTxY}
                  x2={bounceX}
                  y2={groundY}
                  stroke="#94A3B8"
                  strokeWidth={1.3}
                  strokeDasharray="4 4"
                />
                <text
                  x={txX - 8}
                  y={imgTxY + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize={10}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  −ht
                </text>
              </g>
            )}

            {/* Reflected Path (d_2 = TX -> Bounce -> RX) */}
            <polyline
              points={`${txX},${txY} ${bounceX},${groundY} ${rxX},${rxY}`}
              fill="none"
              stroke="#D97706"
              strokeWidth={2.2}
              strokeDasharray="6 3"
            />

            {/* Direct Line-of-Sight Path (d_1 = TX -> RX) */}
            <line
              x1={txX}
              y1={txY}
              x2={rxX}
              y2={rxY}
              stroke="#0284C7"
              strokeWidth={2.4}
            />

            {/* TX Antenna Mast */}
            <line x1={txX} y1={groundY} x2={txX} y2={txY} stroke="#0F172A" strokeWidth={3} />
            <polygon
              points={`${txX - 6},${txY + 2} ${txX + 6},${txY + 2} ${txX},${txY - 7}`}
              fill="#0284C7"
            />
            <text
              x={txX - 10}
              y={(groundY + txY) / 2 + 4}
              textAnchor="end"
              fill="#0F172A"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              ht={params.ht}m
            </text>

            {/* RX Antenna Mast */}
            <line x1={rxX} y1={groundY} x2={rxX} y2={rxY} stroke="#0F172A" strokeWidth={3} />
            <circle cx={rxX} cy={rxY} r={4.5} fill="#0F172A" stroke="#FFFFFF" strokeWidth={1.5} />
            <text
              x={rxX + 8}
              y={rxY - 6}
              textAnchor="start"
              fill="#0F172A"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              hr={params.hr}m
            </text>

            {/* Reflection Point Marker & Grazing Angle */}
            <circle cx={bounceX} cy={groundY} r={4} fill="#D97706" stroke="#FFFFFF" strokeWidth={1.2} />
            <text
              x={bounceX}
              y={groundY + 15}
              textAnchor="middle"
              fill="#92400E"
              fontSize={10}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              xr = {formatDistance(sample.reflectionPointX)} · θi = {sample.grazingAngleDeg.toFixed(2)}°
            </text>

            {/* Path Labels */}
            <text
              x={(txX + rxX) / 2}
              y={(txY + rxY) / 2 - 8}
              textAnchor="middle"
              fill="#0369A1"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              Direct d₁ = {sample.dLos.toFixed(2)} m
            </text>
            <text
              x={(txX + bounceX) / 2 + 12}
              y={(txY + groundY) / 2 + 14}
              textAnchor="start"
              fill="#B45309"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fontWeight={600}
            >
              Reflected d₂ = {sample.dRef.toFixed(2)} m
            </text>

            {/* Scale Bar Overlay (Top Right) */}
            <g transform={`translate(${W - 190}, 16)`}>
              <rect
                x={0}
                y={0}
                width={174}
                height={42}
                fill="#FFFFFF"
                fillOpacity={0.92}
                stroke="#CBD5E1"
                strokeWidth={1}
                rx={2}
              />
              <text
                x={10}
                y={15}
                fill="#334155"
                fontSize={9.5}
                fontFamily="IBM Plex Mono, monospace"
                fontWeight={600}
              >
                SCALE · V:H = {trueScale ? '1.0 : 1' : `${vhRatio.toFixed(1)} : 1`}
              </text>
              <line
                x1={10}
                y1={28}
                x2={Math.min(10 + horizBarPx, 110)}
                y2={28}
                stroke="#0F172A"
                strokeWidth={2}
              />
              <line x1={10} y1={24} x2={10} y2={32} stroke="#0F172A" strokeWidth={1.5} />
              <line
                x1={Math.min(10 + horizBarPx, 110)}
                y1={24}
                x2={Math.min(10 + horizBarPx, 110)}
                y2={32}
                stroke="#0F172A"
                strokeWidth={1.5}
              />
              <text
                x={Math.min(10 + horizBarPx, 110) + 6}
                y={31}
                fill="#0F172A"
                fontSize={10}
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatDistance(horizBarMeters)}
              </text>
            </g>
          </svg>
        </div>

        {/* Phasor Interference Wheel (3 cols) */}
        <div className="lg:col-span-3 p-4 flex flex-col justify-between bg-white">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">Phasor Summation</span>
              <span className={`text-xs font-mono font-semibold ${interferenceState.cls}`}>
                {interferenceState.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-mono tabular-nums">
              Δφ = {sample.deltaPhiWrappedDeg.toFixed(1)}° ({(sample.deltaPhiRad / Math.PI).toFixed(2)}π rad)
            </p>
          </div>

          <div className="my-2 flex justify-center">
            <svg width={148} height={148} viewBox="0 0 148 148" aria-label="E-field phasor diagram">
              <circle
                cx={phasorCenter}
                cy={phasorCenter}
                r={phasorRadius}
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <line
                x1={10}
                y1={phasorCenter}
                x2={138}
                y2={phasorCenter}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              <line
                x1={phasorCenter}
                y1={10}
                x2={phasorCenter}
                y2={138}
                stroke="#E2E8F0"
                strokeWidth={1}
              />
              {/* Direct E_LOS vector */}
              <line
                x1={phasorCenter}
                y1={phasorCenter}
                x2={pDirectEndX}
                y2={pDirectEndY}
                stroke="#0284C7"
                strokeWidth={2.5}
              />
              {/* Reflected vector tip-to-tail */}
              <line
                x1={pDirectEndX}
                y1={pDirectEndY}
                x2={pRefEndX}
                y2={pRefEndY}
                stroke="#D97706"
                strokeWidth={2}
                strokeDasharray="3 2"
              />
              {/* Resultant E_tot */}
              <line
                x1={phasorCenter}
                y1={phasorCenter}
                x2={pRefEndX}
                y2={pRefEndY}
                stroke="#0F172A"
                strokeWidth={2.5}
              />
              <circle cx={pRefEndX} cy={pRefEndY} r={3.5} fill="#0F172A" />
            </svg>
          </div>

          <div className="space-y-1 text-xs font-mono tabular-nums border-t border-slate-100 pt-2">
            <div className="flex justify-between">
              <span className="text-slate-500">|E_tot / E_LOS|</span>
              <span className="font-semibold text-slate-900">{relGain.toFixed(3)}×</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">20·log₁₀ Gain</span>
              <span className="font-semibold text-slate-900">
                {(20 * Math.log10(Math.max(relGain, 1e-6))).toFixed(2)} dB
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Distance Scrubber Footer */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center gap-4">
        <label
          htmlFor="probe-d-slider"
          className="text-xs font-medium text-slate-700 whitespace-nowrap shrink-0"
        >
          Probe Distance d:
        </label>
        <input
          id="probe-d-slider"
          type="range"
          min={0}
          max={1000}
          value={Number.isFinite(sliderVal) ? Math.max(0, Math.min(1000, sliderVal)) : 500}
          onChange={(e) => {
            const frac = Number(e.target.value) / 1000;
            const dVal = Math.pow(
              10,
              Math.log10(safeMin) + frac * (Math.log10(safeMax) - Math.log10(safeMin))
            );
            onProbeDChange(Number(dVal.toPrecision(4)));
          }}
          className="lab-slider flex-1 min-w-[160px]"
        />
        <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 w-24 text-right">
          {formatDistance(probeD)}
        </span>
      </div>
    </section>
  );
};
