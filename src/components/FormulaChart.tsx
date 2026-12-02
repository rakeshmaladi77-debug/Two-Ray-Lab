import React, { useMemo } from 'react';
import {
  evaluateTwoRayAtDistance,
  formatDistance,
  getCharacteristicDistances,
  TwoRayParams,
} from '../physics/twoRayModel';

interface FormulaChartProps {
  params: TwoRayParams;
  probeD: number;
}

const Frac: React.FC<{ num: React.ReactNode; den: React.ReactNode }> = ({ num, den }) => (
  <span className="inline-flex flex-col items-center align-middle mx-1 leading-tight">
    <span className="border-b border-slate-700 px-1 pb-0.5 text-[0.9em]">{num}</span>
    <span className="pt-0.5 text-[0.9em]">{den}</span>
  </span>
);

export const FormulaChart: React.FC<FormulaChartProps> = ({ params, probeD }) => {
  const sample = useMemo(
    () => evaluateTwoRayAtDistance(probeD, params),
    [probeD, params]
  );
  const charDist = useMemo(() => getCharacteristicDistances(params), [params]);

  return (
    <section
      id="formula-chart"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Two-Ray Propagation Formula Chart
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Reference equations for manual plotting, path difference derivation, reflection coefficients, and asymptotic slopes
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-600">
          Evaluated at d = {formatDistance(probeD)} · λ = {charDist.wavelength.toFixed(4)} m
        </span>
      </div>

      <div className="p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {/* 01. Direct & Reflected Path Lengths */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              01. Direct &amp; Ground-Reflected Path Lengths
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                d<sub>1</sub> = √[ d² + (h<sub>t</sub> − h<sub>r</sub>)² ]
              </div>
              <div>
                d<sub>2</sub> = √[ d² + (h<sub>t</sub> + h<sub>r</sub>)² ]
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 pt-2 border-t border-slate-200/80">
            d₁ = {sample.dLos.toFixed(3)} m · d₂ = {sample.dRef.toFixed(3)} m
          </div>
        </article>

        {/* 02. Path Difference & Phase Difference */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              02. Path Difference (Δd) &amp; Phase (Δφ)
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                Δd = d<sub>2</sub> − d<sub>1</sub> ≈{' '}
                <Frac
                  num={
                    <>
                      2 h<sub>t</sub> h<sub>r</sub>
                    </>
                  }
                  den="d"
                />
                <span className="text-slate-500 ml-1">(d ≫ h<sub>t</sub>, h<sub>r</sub>)</span>
              </div>
              <div>
                Δφ ={' '}
                <Frac num="2π · Δd" den="λ" /> ≈{' '}
                <Frac
                  num={
                    <>
                      4π h<sub>t</sub> h<sub>r</sub>
                    </>
                  }
                  den="λ d"
                />
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 pt-2 border-t border-slate-200/80">
            Δd = {sample.deltaD.toFixed(4)} m · Δφ = {sample.deltaPhiRad.toFixed(3)} rad
          </div>
        </article>

        {/* 03. Fresnel Ground Reflection Coefficient */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              03. Ground Reflection Coefficient (Γ)
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                Γ<sub>⊥</sub> ={' '}
                <Frac
                  num={
                    <>
                      sin θ<sub>i</sub> − √(ε<sub>r</sub> − cos² θ<sub>i</sub>)
                    </>
                  }
                  den={
                    <>
                      sin θ<sub>i</sub> + √(ε<sub>r</sub> − cos² θ<sub>i</sub>)
                    </>
                  }
                />
              </div>
              <div>
                Γ<sub>∥</sub> ={' '}
                <Frac
                  num={
                    <>
                      ε<sub>r</sub> sin θ<sub>i</sub> − √(ε<sub>r</sub> − cos² θ<sub>i</sub>)
                    </>
                  }
                  den={
                    <>
                      ε<sub>r</sub> sin θ<sub>i</sub> + √(ε<sub>r</sub> − cos² θ<sub>i</sub>)
                    </>
                  }
                />
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600 pt-2 border-t border-slate-200/80">
            θi = {sample.grazingAngleDeg.toFixed(2)}° · Γ = {sample.gammaRe.toFixed(3)} (
            {params.groundType === 'pec' ? 'Ideal PEC' : `εr=${params.permittivityEr}`})
          </div>
        </article>

        {/* 04. Exact Two-Ray Received Power */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              04. Exact Two-Ray Received Power
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                P<sub>r</sub> = P<sub>t</sub> G<sub>t</sub> G<sub>r</sub>{' '}
                <Frac num="λ" den="4π" />
                ²{' '}
                <span className="border-x border-slate-700 px-1.5 py-0.5 inline-block">
                  <Frac num="1" den={<>d<sub>1</sub></>} /> + Γ{' '}
                  <Frac num={<>e<sup>−jΔφ</sup></>} den={<>d<sub>2</sub></>} />
                </span>
                ²
              </div>
              <div className="text-[11px] text-slate-500">
                For Γ = −1 &amp; d₁ ≈ d₂ ≈ d: P<sub>r</sub> = 4 P<sub>FS</sub> sin²(Δφ/2)
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-sky-700 font-semibold pt-2 border-t border-slate-200/80">
            Pr(Exact) = {sample.prExactDbm.toFixed(2)} dBm
          </div>
        </article>

        {/* 05. Asymptotic Far-Field Approximation */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              05. Asymptotic d⁻⁴ Law (d ≫ d<sub>c</sub>)
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                P<sub>r</sub> ≈ P<sub>t</sub> G<sub>t</sub> G<sub>r</sub>{' '}
                <Frac
                  num={
                    <>
                      h<sub>t</sub>² h<sub>r</sub>²
                    </>
                  }
                  den={
                    <>
                      d⁴ L
                    </>
                  }
                />
              </div>
              <div className="text-[11px] text-slate-600">
                PL(dB) = 40 log₁₀(d) − 10 log₁₀(G<sub>t</sub> G<sub>r</sub> h<sub>t</sub>² h<sub>r</sub>²)
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-amber-700 font-semibold pt-2 border-t border-slate-200/80">
            Pr(Approx) = {sample.prApproxDbm.toFixed(2)} dBm (−40 dB/dec)
          </div>
        </article>

        {/* 06. Crossover & Interference Extrema */}
        <article className="p-4 bg-slate-50/60 border border-slate-200 rounded-md flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-900 mb-2">
              06. Crossover Distance &amp; Extrema (Γ = −1)
            </h3>
            <div className="p-3 bg-white border border-slate-200 rounded font-mono text-xs text-slate-900 space-y-2">
              <div>
                d<sub>c</sub> ={' '}
                <Frac
                  num={
                    <>
                      4π h<sub>t</sub> h<sub>r</sub>
                    </>
                  }
                  den="λ"
                />{' '}
                (Slope break −20 → −40 dB/dec)
              </div>
              <div className="text-[11px] text-slate-600">
                Peaks: Δφ = (2k+1)π · Nulls: Δφ = 2kπ
              </div>
            </div>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-700 font-semibold pt-2 border-t border-slate-200/80">
            dc = {formatDistance(charDist.crossoverDc)} · Last Peak = {formatDistance(charDist.lastPeakD)}
          </div>
        </article>
      </div>
    </section>
  );
};
