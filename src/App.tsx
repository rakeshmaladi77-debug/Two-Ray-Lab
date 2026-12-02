import { useRef, useState } from 'react';
import { Printer } from 'lucide-react';
import { CalculatorPanel } from './components/CalculatorPanel';
import { FormulaChart } from './components/FormulaChart';
import { GraphPaperPlot } from './components/GraphPaperPlot';
import { ParameterSidebar } from './components/ParameterSidebar';
import { RayGeometryCanvas } from './components/RayGeometryCanvas';
import {
  ManualPoint,
  PaperTheme,
  PRESET_SCENARIOS,
  PresetScenario,
  ScaleMode,
  TwoRayParams,
} from './physics/twoRayModel';

const DEFAULT_PRESET = PRESET_SCENARIOS[0];

export function App() {
  const [params, setParams] = useState<TwoRayParams>(DEFAULT_PRESET.params);
  const [scaleMode, setScaleMode] = useState<ScaleMode>('log');
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('cyan');

  const [xMin, setXMin] = useState<number>(DEFAULT_PRESET.xMin);
  const [xMax, setXMax] = useState<number>(DEFAULT_PRESET.xMax);
  const [yMin, setYMin] = useState<number>(DEFAULT_PRESET.yMin);
  const [yMax, setYMax] = useState<number>(DEFAULT_PRESET.yMax);
  const [yStep, setYStep] = useState<number>(10);

  const [probeD, setProbeD] = useState<number>(DEFAULT_PRESET.probeD);
  const [manualPoints, setManualPoints] = useState<ManualPoint[]>([]);

  const [showExactCurve, setShowExactCurve] = useState<boolean>(true);
  const [showApproxCurve, setShowApproxCurve] = useState<boolean>(true);
  const [showFsplCurve, setShowFsplCurve] = useState<boolean>(true);
  const [showExtrema, setShowExtrema] = useState<boolean>(true);

  const graphSvgRef = useRef<SVGSVGElement | null>(null);

  const handleApplyPreset = (preset: PresetScenario) => {
    setParams(preset.params);
    setXMin(preset.xMin);
    setXMax(preset.xMax);
    setYMin(preset.yMin);
    setYMax(preset.yMax);
    setProbeD(preset.probeD);
  };

  const handleAddManualPoint = (d: number, prDbm: number) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setManualPoints((prev) => [...prev, { id, d, prDbm }]);
  };

  const handleRemoveManualPoint = (id: string) => {
    setManualPoints((prev) => prev.filter((p) => p.id !== id));
  };

  const handleExportSvg = () => {
    const svgEl = graphSvgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `two-ray-graph-paper-${params.freqMHz}MHz.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar: Strict 3-zone contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#graph-paper"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Two-Ray Lab
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#graph-paper"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Graph Paper
            </a>
            <a
              href="#ray-geometry"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Ray Geometry
            </a>
            <a
              href="#calculator"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Calculator
            </a>
            <a
              href="#formula-chart"
              className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Formula Chart
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Sheet
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-6">
        {/* Intro Context Line */}
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Two-Ray Ground Reflection Model &amp; Manual Graph Paper
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Plot received power manually on calibrated log or linear engineering paper, inspect direct vs. reflected ray geometry, and verify path difference calculations.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500">
            f = {params.freqMHz} MHz · ht = {params.ht} m · hr = {params.hr} m · Pt = {params.txPowerDbm} dBm
          </div>
        </div>

        {/* Asymmetric Split Console: Parameter Column + Primary Graph Paper & Geometry Stage */}
        <div className="flex flex-col xl:flex-row items-start gap-5">
          <ParameterSidebar
            params={params}
            onParamsChange={setParams}
            onApplyPreset={handleApplyPreset}
            xMin={xMin}
            xMax={xMax}
            yMin={yMin}
            yMax={yMax}
            yStep={yStep}
            onScaleRangeChange={({ xMin: nxMin, xMax: nxMax, yMin: nyMin, yMax: nyMax, yStep: nyStep }) => {
              setXMin(nxMin);
              setXMax(nxMax);
              setYMin(nyMin);
              setYMax(nyMax);
              setYStep(nyStep);
            }}
            showApproxCurve={showApproxCurve}
            onToggleApproxCurve={() => setShowApproxCurve((v) => !v)}
            showFsplCurve={showFsplCurve}
            onToggleFsplCurve={() => setShowFsplCurve((v) => !v)}
            showExtrema={showExtrema}
            onToggleExtrema={() => setShowExtrema((v) => !v)}
          />

          <div className="flex-1 min-w-0 w-full space-y-5">
            <GraphPaperPlot
              params={params}
              scaleMode={scaleMode}
              onScaleModeChange={setScaleMode}
              paperTheme={paperTheme}
              onPaperThemeChange={setPaperTheme}
              xMin={xMin}
              xMax={xMax}
              yMin={yMin}
              yMax={yMax}
              yStep={yStep}
              probeD={probeD}
              onProbeDChange={setProbeD}
              manualPoints={manualPoints}
              onAddManualPoint={handleAddManualPoint}
              onRemoveManualPoint={handleRemoveManualPoint}
              onClearManualPoints={() => setManualPoints([])}
              showExactCurve={showExactCurve}
              onToggleExactCurve={() => setShowExactCurve((v) => !v)}
              showApproxCurve={showApproxCurve}
              showFsplCurve={showFsplCurve}
              showExtrema={showExtrema}
              svgRef={graphSvgRef}
              onExportSvg={handleExportSvg}
            />

            <RayGeometryCanvas
              params={params}
              probeD={probeD}
              xMin={xMin}
              xMax={xMax}
              onProbeDChange={setProbeD}
            />
          </div>
        </div>

        {/* Link Calculator & Manual Plotting Coordinate Worksheet */}
        <CalculatorPanel
          params={params}
          probeD={probeD}
          onProbeDChange={setProbeD}
          xMin={xMin}
          xMax={xMax}
          scaleMode={scaleMode}
          manualPoints={manualPoints}
          onAddManualPoint={handleAddManualPoint}
        />

        {/* Reference Formula Chart */}
        <FormulaChart params={params} probeD={probeD} />
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Two-Ray Ground Reflection Propagation Workbench</span>
          <span className="font-mono tabular-nums">c = 2.99792458 × 10⁸ m/s</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
