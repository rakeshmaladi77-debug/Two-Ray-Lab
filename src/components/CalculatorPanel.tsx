import React, { useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import {
  evaluateTwoRayAtDistance,
  formatDistance,
  formatPowerWatts,
  getCharacteristicDistances,
  ManualPoint,
  ScaleMode,
  TwoRayParams,
} from '../physics/twoRayModel';

interface CalculatorPanelProps {
  params: TwoRayParams;
  probeD: number;
  onProbeDChange: (d: number) => void;
  xMin: number;
  xMax: number;
  scaleMode: ScaleMode;
  manualPoints: ManualPoint[];
  onAddManualPoint: (d: number, prDbm: number) => void;
}

export const CalculatorPanel: React.FC<CalculatorPanelProps> = ({
  params,
  probeD,
  onProbeDChange,
  xMin,
  xMax,
  scaleMode,
  manualPoints,
  onAddManualPoint,
}) => {
  const [tableStepCount, setTableStepCount] = useState<number>(12);

  const sample = useMemo(
    () => evaluateTwoRayAtDistance(probeD, params),
    [probeD, params]
  );
  const charDist = useMemo(() => getCharacteristicDistances(params), [params]);

  const worksheetRows = useMemo(() => {
    const rows = [];
    const safeMin = Math.max(xMin, 0.5);
    const safeMax = Math.max(xMax, safeMin + 1);
    const count = Math.max(4, Math.min(25, tableStepCount));

    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const d =
        scaleMode === 'log'
          ? Math.pow(10, Math.log10(safeMin) + t * (Math.log10(safeMax) - Math.log10(safeMin)))
          : safeMin + t * (safeMax - safeMin);
      const roundedD = d >= 100 ? Math.round(d) : Number(d.toFixed(2));
      rows.push(evaluateTwoRayAtDistance(roundedD, params));
    }
    return rows;
  }, [params, xMin, xMax, scaleMode, tableStepCount]);

  const handleExportCsv = () => {
    const header = [
      'Distance_d_m',
      'Direct_dLOS_m',
      'Reflected_dRef_m',
      'PathDiff_DeltaD_m',
      'PhaseDiff_DeltaPhi_deg',
      'Pr_Exact_dBm',
      'Pr_Approx_d4_dBm',
      'Pr_FSPL_dBm',
      'PathLoss_Exact_dB',
    ].join(',');

    const lines = worksheetRows.map((r) =>
      [
        r.d.toFixed(3),
        r.dLos.toFixed(4),
        r.dRef.toFixed(4),
        r.deltaD.toExponential(4),
        r.deltaPhiWrappedDeg.toFixed(2),
        r.prExactDbm.toFixed(3),
        r.prApproxDbm.toFixed(3),
        r.prFsplDbm.toFixed(3),
        r.pathLossExactDb.toFixed(3),
      ].join(',')
    );

    const blob = new Blob([[header, ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `two-ray-worksheet-${params.freqMHz}MHz.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const sortedManual = useMemo(
    () => [...manualPoints].sort((a, b) => a.d - b.d),
    [manualPoints]
  );

  const isFarFieldAsymptotic = probeD >= charDist.crossoverDc;

  return (
    <section
      id="calculator"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      {/* Calculator Header */}
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Two-Ray Link Calculator &amp; Plotting Worksheet
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact path geometry, phase difference, and received power calculator for manual graph paper plotting
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="calc-dist-input" className="text-xs font-medium text-slate-700">
              Target d (m):
            </label>
            <input
              id="calc-dist-input"
              type="number"
              min={0.5}
              max={100000}
              step={1}
              value={Number(probeD.toFixed(2))}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v >= 0.1) {
                  onProbeDChange(v);
                }
              }}
              className="w-28 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:border-sky-600"
            />
          </div>

          <button
            type="button"
            onClick={() => onAddManualPoint(probeD, Number(sample.prExactDbm.toFixed(2)))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-700 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Pin to Manual Plot
          </button>
        </div>
      </div>

      {/* Step-by-Step Readout Grid */}
      <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 border-b border-slate-200">
        {/* Card 1: Received Power */}
        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-md space-y-2">
          <div className="text-xs font-medium text-slate-500">Exact Received Power Pr</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {sample.prExactDbm.toFixed(2)}
            <span className="text-xs font-normal text-slate-500 ml-1.5">dBm</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/80">
            <div className="flex justify-between">
              <span>Linear Power</span>
              <span className="font-medium text-slate-800">
                {formatPowerWatts(sample.prExactMw / 1000)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Asymptotic d⁻⁴</span>
              <span>{sample.prApproxDbm.toFixed(2)} dBm</span>
            </div>
            <div className="flex justify-between">
              <span>Free-Space d⁻²</span>
              <span>{sample.prFsplDbm.toFixed(2)} dBm</span>
            </div>
          </div>
        </div>

        {/* Card 2: Path Geometry */}
        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-md space-y-2">
          <div className="text-xs font-medium text-slate-500">Direct &amp; Reflected Paths</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-sky-700">
            {sample.deltaD < 0.01 ? sample.deltaD.toExponential(3) : sample.deltaD.toFixed(4)}
            <span className="text-xs font-normal text-slate-500 ml-1.5">m (Δd)</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/80">
            <div className="flex justify-between">
              <span>Direct d₁</span>
              <span className="font-medium text-slate-800">{sample.dLos.toFixed(3)} m</span>
            </div>
            <div className="flex justify-between">
              <span>Reflected d₂</span>
              <span className="font-medium text-slate-800">{sample.dRef.toFixed(3)} m</span>
            </div>
            <div className="flex justify-between">
              <span>Approx 2·ht·hr/d</span>
              <span>
                {sample.deltaDApprox < 0.01
                  ? sample.deltaDApprox.toExponential(3)
                  : sample.deltaDApprox.toFixed(4)}{' '}
                m
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Phase & Ground Reflection */}
        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-md space-y-2">
          <div className="text-xs font-medium text-slate-500">Phase &amp; Ground Reflection</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-amber-700">
            {sample.deltaPhiWrappedDeg.toFixed(1)}°
            <span className="text-xs font-normal text-slate-500 ml-1.5">Δφ (mod 360°)</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/80">
            <div className="flex justify-between">
              <span>Total Δφ</span>
              <span className="font-medium text-slate-800">
                {sample.deltaPhiRad.toFixed(3)} rad
              </span>
            </div>
            <div className="flex justify-between">
              <span>Grazing Angle θi</span>
              <span>{sample.grazingAngleDeg.toFixed(2)}°</span>
            </div>
            <div className="flex justify-between">
              <span>Reflection Γ</span>
              <span>{sample.gammaRe.toFixed(3)}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Characteristic Distances & Path Loss */}
        <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-md space-y-2">
          <div className="text-xs font-medium text-slate-500">Crossover &amp; Path Loss</div>
          <div className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {sample.pathLossExactDb.toFixed(2)}
            <span className="text-xs font-normal text-slate-500 ml-1.5">dB loss</span>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/80">
            <div className="flex justify-between">
              <span>Wavelength λ</span>
              <span className="font-medium text-slate-800">
                {charDist.wavelength.toFixed(4)} m
              </span>
            </div>
            <div className="flex justify-between">
              <span>Crossover dc</span>
              <span className="font-medium text-slate-800">
                {formatDistance(charDist.crossoverDc)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Regime</span>
              <span className={isFarFieldAsymptotic ? 'text-amber-700 font-semibold' : 'text-sky-700 font-semibold'}>
                {isFarFieldAsymptotic ? 'Asymptotic d⁻⁴' : 'Interference'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Worksheet Coordinate Table */}
      <div className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Manual Graph Coordinate Table
            </h3>
            <p className="text-xs text-slate-500">
              Use these exact coordinates to plot points manually on paper or pin them onto the interactive sheet above.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="table-rows-select" className="text-xs text-slate-600">
              Points:
            </label>
            <select
              id="table-rows-select"
              value={tableStepCount}
              onChange={(e) => setTableStepCount(Number(e.target.value))}
              className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            >
              <option value={8}>8 rows</option>
              <option value={12}>12 rows</option>
              <option value={16}>16 rows</option>
              <option value={20}>20 rows</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white text-slate-800 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2 px-3">Distance d</th>
                <th className="py-2 px-3">d₁ (Direct)</th>
                <th className="py-2 px-3">d₂ (Reflected)</th>
                <th className="py-2 px-3">Δd (m)</th>
                <th className="py-2 px-3">Δφ (deg)</th>
                <th className="py-2 px-3">Pr Exact (dBm)</th>
                <th className="py-2 px-3">Pr Approx d⁻⁴</th>
                <th className="py-2 px-3">Pr FSPL d⁻²</th>
                <th className="py-2 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {worksheetRows.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-1.5 px-3 font-semibold text-slate-900">
                    {formatDistance(row.d)}
                  </td>
                  <td className="py-1.5 px-3 text-slate-700">{row.dLos.toFixed(2)} m</td>
                  <td className="py-1.5 px-3 text-slate-700">{row.dRef.toFixed(2)} m</td>
                  <td className="py-1.5 px-3 text-slate-700">
                    {row.deltaD < 0.01 ? row.deltaD.toExponential(2) : row.deltaD.toFixed(4)}
                  </td>
                  <td className="py-1.5 px-3 text-slate-700">
                    {row.deltaPhiWrappedDeg.toFixed(1)}°
                  </td>
                  <td className="py-1.5 px-3 font-semibold text-sky-700">
                    {row.prExactDbm.toFixed(2)}
                  </td>
                  <td className="py-1.5 px-3 text-amber-700">{row.prApproxDbm.toFixed(2)}</td>
                  <td className="py-1.5 px-3 text-red-700">{row.prFsplDbm.toFixed(2)}</td>
                  <td className="py-1.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onProbeDChange(row.d);
                        onAddManualPoint(row.d, Number(row.prExactDbm.toFixed(2)));
                      }}
                      className="text-emerald-700 hover:text-emerald-900 font-sans font-medium whitespace-nowrap"
                    >
                      + Plot
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Manual Points Verification Log (visible when user plots points) */}
        {sortedManual.length > 0 && (
          <div className="pt-3">
            <h4 className="text-xs font-semibold text-slate-900 mb-2">
              Manual Plotted Points Accuracy Check ({sortedManual.length} points)
            </h4>
            <div className="overflow-x-auto border border-emerald-200 rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-50/70 border-b border-emerald-200 text-emerald-900 font-medium">
                    <th className="py-1.5 px-3">Point</th>
                    <th className="py-1.5 px-3">Plotted d</th>
                    <th className="py-1.5 px-3">Plotted Pr (dBm)</th>
                    <th className="py-1.5 px-3">Exact Pr (dBm)</th>
                    <th className="py-1.5 px-3">Error ΔPr (dB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-100 font-mono tabular-nums">
                  {sortedManual.map((pt, i) => {
                    const exact = evaluateTwoRayAtDistance(pt.d, params).prExactDbm;
                    const err = pt.prDbm - exact;
                    return (
                      <tr key={pt.id}>
                        <td className="py-1.5 px-3 font-semibold text-emerald-800">M{i + 1}</td>
                        <td className="py-1.5 px-3 text-slate-800">{formatDistance(pt.d)}</td>
                        <td className="py-1.5 px-3 text-slate-900">{pt.prDbm.toFixed(2)}</td>
                        <td className="py-1.5 px-3 text-sky-700">{exact.toFixed(2)}</td>
                        <td
                          className={`py-1.5 px-3 font-medium ${
                            Math.abs(err) <= 1.5 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {err >= 0 ? `+${err.toFixed(2)}` : err.toFixed(2)} dB
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
