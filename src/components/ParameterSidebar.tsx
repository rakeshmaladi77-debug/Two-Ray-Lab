import React from 'react';
import {
  PRESET_SCENARIOS,
  PresetScenario,
  TwoRayParams,
} from '../physics/twoRayModel';

interface ParameterSidebarProps {
  params: TwoRayParams;
  onParamsChange: (next: TwoRayParams) => void;
  onApplyPreset: (preset: PresetScenario) => void;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  yStep: number;
  onScaleRangeChange: (next: {
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
    yStep: number;
  }) => void;
  showApproxCurve: boolean;
  onToggleApproxCurve: () => void;
  showFsplCurve: boolean;
  onToggleFsplCurve: () => void;
  showExtrema: boolean;
  onToggleExtrema: () => void;
}

interface NumericFieldProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const NumericSliderField: React.FC<NumericFieldProps> = ({
  id,
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-700">
          {label}
        </label>
        <div className="flex items-center gap-1">
          <input
            id={id}
            type="number"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(Math.max(min, Math.min(max, parsed)));
              }
            }}
            className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums bg-white border border-slate-300 rounded focus:outline-none focus:border-sky-600"
          />
          <span className="text-xs font-mono text-slate-500 w-9">{unit}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={`${label} slider`}
        className="lab-slider w-full"
      />
    </div>
  );
};

export const ParameterSidebar: React.FC<ParameterSidebarProps> = ({
  params,
  onParamsChange,
  onApplyPreset,
  xMin,
  xMax,
  yMin,
  yMax,
  yStep,
  onScaleRangeChange,
  showApproxCurve,
  onToggleApproxCurve,
  showFsplCurve,
  onToggleFsplCurve,
  showExtrema,
  onToggleExtrema,
}) => {
  const update = <K extends keyof TwoRayParams>(key: K, val: TwoRayParams[K]) => {
    onParamsChange({ ...params, [key]: val });
  };

  return (
    <aside className="w-full xl:w-[348px] shrink-0 space-y-4">
      {/* Presets */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <label
          htmlFor="preset-select"
          className="block text-xs font-semibold text-slate-900 mb-2"
        >
          Reference Scenarios
        </label>
        <select
          id="preset-select"
          defaultValue=""
          onChange={(e) => {
            const found = PRESET_SCENARIOS.find((p) => p.id === e.target.value);
            if (found) onApplyPreset(found);
          }}
          className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:border-sky-600"
        >
          <option value="" disabled>
            Load an RF propagation scenario...
          </option>
          {PRESET_SCENARIOS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name} ({preset.summary})
            </option>
          ))}
        </select>
      </div>

      {/* Transmitter & Antenna Heights */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
        <h2 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-100">
          Link &amp; Antenna Geometry
        </h2>

        <NumericSliderField
          id="param-freq"
          label="Carrier Frequency f"
          unit="MHz"
          value={params.freqMHz}
          min={30}
          max={10000}
          step={10}
          onChange={(v) => update('freqMHz', v)}
        />

        <NumericSliderField
          id="param-pt"
          label="Transmit Power Pt"
          unit="dBm"
          value={params.txPowerDbm}
          min={-10}
          max={60}
          step={0.5}
          onChange={(v) => update('txPowerDbm', v)}
        />

        <NumericSliderField
          id="param-ht"
          label="TX Antenna Height ht"
          unit="m"
          value={params.ht}
          min={1}
          max={150}
          step={0.5}
          onChange={(v) => update('ht', v)}
        />

        <NumericSliderField
          id="param-hr"
          label="RX Antenna Height hr"
          unit="m"
          value={params.hr}
          min={0.5}
          max={50}
          step={0.1}
          onChange={(v) => update('hr', v)}
        />

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div>
            <label htmlFor="param-gt" className="block text-[11px] font-medium text-slate-600 mb-1">
              Gt (dBi)
            </label>
            <input
              id="param-gt"
              type="number"
              step={0.5}
              min={-10}
              max={30}
              value={params.gtDbi}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) update('gtDbi', v);
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label htmlFor="param-gr" className="block text-[11px] font-medium text-slate-600 mb-1">
              Gr (dBi)
            </label>
            <input
              id="param-gr"
              type="number"
              step={0.5}
              min={-10}
              max={30}
              value={params.grDbi}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) update('grDbi', v);
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label htmlFor="param-loss" className="block text-[11px] font-medium text-slate-600 mb-1">
              Loss L (dB)
            </label>
            <input
              id="param-loss"
              type="number"
              step={0.5}
              min={0}
              max={30}
              value={params.systemLossDb}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v)) update('systemLossDb', Math.max(0, v));
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>
      </div>

      {/* Ground Reflection Model */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-100">
          Ground Reflection Coefficient (Γ)
        </h2>

        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
          <button
            type="button"
            onClick={() => update('groundType', 'pec')}
            className={`px-2 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              params.groundType === 'pec'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ideal PEC (Γ = −1)
          </button>
          <button
            type="button"
            onClick={() => update('groundType', 'dielectric')}
            className={`px-2 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
              params.groundType === 'dielectric'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Dielectric Earth
          </button>
        </div>

        {params.groundType === 'dielectric' && (
          <div className="space-y-3 pt-1">
            <NumericSliderField
              id="param-er"
              label="Rel. Permittivity εr"
              unit=""
              value={params.permittivityEr}
              min={2}
              max={81}
              step={1}
              onChange={(v) => update('permittivityEr', v)}
            />
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => update('polarization', 'vertical')}
                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  params.polarization === 'vertical'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Vertical (Γ∥)
              </button>
              <button
                type="button"
                onClick={() => update('polarization', 'horizontal')}
                className={`px-2 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  params.polarization === 'horizontal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Horizontal (Γ⊥)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Graph Paper Scale & Curve Overlays */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <h2 className="text-xs font-semibold text-slate-900 pb-2 border-b border-slate-100">
          Graph Paper Scale &amp; Overlays
        </h2>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="scale-xmin" className="block text-[11px] font-medium text-slate-600 mb-1">
              X Min (m)
            </label>
            <input
              id="scale-xmin"
              type="number"
              min={1}
              max={xMax - 5}
              value={xMin}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v >= 1 && v < xMax) {
                  onScaleRangeChange({ xMin: v, xMax, yMin, yMax, yStep });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label htmlFor="scale-xmax" className="block text-[11px] font-medium text-slate-600 mb-1">
              X Max (m)
            </label>
            <input
              id="scale-xmax"
              type="number"
              min={xMin + 5}
              max={100000}
              value={xMax}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v > xMin) {
                  onScaleRangeChange({ xMin, xMax: v, yMin, yMax, yStep });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label htmlFor="scale-ymin" className="block text-[11px] font-medium text-slate-600 mb-1">
              Y Min (dBm)
            </label>
            <input
              id="scale-ymin"
              type="number"
              min={-200}
              max={yMax - 10}
              step={10}
              value={yMin}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v < yMax) {
                  onScaleRangeChange({ xMin, xMax, yMin: v, yMax, yStep });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
          <div>
            <label htmlFor="scale-ymax" className="block text-[11px] font-medium text-slate-600 mb-1">
              Y Max (dBm)
            </label>
            <input
              id="scale-ymax"
              type="number"
              min={yMin + 10}
              max={60}
              step={10}
              value={yMax}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (!Number.isNaN(v) && v > yMin) {
                  onScaleRangeChange({ xMin, xMax, yMin, yMax: v, yStep });
                }
              }}
              className="w-full px-2 py-1 text-xs font-mono tabular-nums border border-slate-300 rounded focus:outline-none focus:border-sky-600"
            />
          </div>
        </div>

        <div>
          <label htmlFor="scale-ystep" className="block text-[11px] font-medium text-slate-600 mb-1">
            Y Major Grid Division
          </label>
          <select
            id="scale-ystep"
            value={yStep}
            onChange={(e) =>
              onScaleRangeChange({
                xMin,
                xMax,
                yMin,
                yMax,
                yStep: Number(e.target.value),
              })
            }
            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:border-sky-600"
          >
            <option value={5}>5 dBm / major div (1 dBm / minor)</option>
            <option value={10}>10 dBm / major div (2 dBm / minor)</option>
            <option value={20}>20 dBm / major div (4 dBm / minor)</option>
          </select>
        </div>

        <div className="space-y-1.5 pt-1 text-xs text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showApproxCurve}
              onChange={onToggleApproxCurve}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Asymptotic d⁻⁴ Slope (−40 dB/dec)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showFsplCurve}
              onChange={onToggleFsplCurve}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Free-Space Friis d⁻² (−20 dB/dec)</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showExtrema}
              onChange={onToggleExtrema}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            <span>Mark Constructive Peaks &amp; Nulls</span>
          </label>
        </div>
      </div>
    </aside>
  );
};
