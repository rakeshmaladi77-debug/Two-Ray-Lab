export const SPEED_OF_LIGHT = 299_792_458; // m/s

export type GroundModelType = 'pec' | 'dielectric';
export type PolarizationType = 'vertical' | 'horizontal';
export type ScaleMode = 'log' | 'linear';
export type PaperTheme = 'cyan' | 'green' | 'graphite';

export interface TwoRayParams {
  txPowerDbm: number;        // Transmit power P_t in dBm
  freqMHz: number;           // Carrier frequency f in MHz
  ht: number;                // Transmitter antenna height h_t in meters
  hr: number;                // Receiver antenna height h_r in meters
  gtDbi: number;             // TX antenna gain G_t in dBi
  grDbi: number;             // RX antenna gain G_r in dBi
  systemLossDb: number;      // System loss factor L in dB (>= 0)
  groundType: GroundModelType;
  permittivityEr: number;    // Relative permittivity epsilon_r (for dielectric ground)
  polarization: PolarizationType;
}

export interface TwoRaySample {
  d: number;                 // Horizontal ground distance (m)
  dLos: number;              // Direct line-of-sight path length d_1 (m)
  dRef: number;              // Ground-reflected path length d_2 (m)
  deltaD: number;            // Exact path difference d_2 - d_1 (m)
  deltaDApprox: number;      // Small-angle approximation 2*ht*hr/d (m)
  deltaPhiRad: number;       // Unwrapped phase difference (rad)
  deltaPhiWrappedDeg: number;// Wrapped phase difference [0, 360) deg
  reflectionPointX: number;  // Ground bounce x-coordinate from TX (m)
  grazingAngleDeg: number;   // Grazing angle theta_i (deg)
  gammaRe: number;           // Real part of reflection coefficient Gamma
  gammaIm: number;           // Imaginary part of reflection coefficient Gamma
  gammaMag: number;          // |Gamma|
  gammaPhaseDeg: number;     // arg(Gamma) in degrees
  eDirectMag: number;        // Relative E-field direct magnitude (1 / d_1)
  eReflectedMag: number;     // Relative E-field reflected magnitude (|Gamma| / d_2)
  eTotalMag: number;         // Normalized total E-field vector magnitude
  prExactDbm: number;        // Exact Two-Ray received power (dBm)
  prExactMw: number;         // Exact Two-Ray received power (mW)
  prApproxDbm: number;       // Asymptotic d^-4 approximation received power (dBm)
  prFsplDbm: number;         // Free-Space Path Loss (Friis) received power (dBm)
  pathLossExactDb: number;   // Two-Ray path loss (P_t + G_t + G_r - L - P_r) in dB
  pathLossApproxDb: number;  // Asymptotic path loss in dB
  pathLossFsplDb: number;    // Free-space path loss in dB
}

export interface TwoRayCharacteristicDistances {
  wavelength: number;        // lambda in meters
  crossoverDc: number;       // d_c = 4*pi*ht*hr / lambda (m)
  lastPeakD: number;         // Last constructive peak where deltaPhi = pi => d = 4*ht*hr/lambda (m)
  nearFieldBreakD: number;   // Max of ht, hr reference
}

export interface ManualPoint {
  id: string;
  d: number;
  prDbm: number;
}

export interface PresetScenario {
  id: string;
  name: string;
  summary: string;
  params: TwoRayParams;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  probeD: number;
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'urban-900',
    name: '900 MHz Cellular Macrocell',
    summary: 'ht = 50 m · hr = 2 m · 40 dBm',
    params: {
      txPowerDbm: 40,
      freqMHz: 900,
      ht: 50,
      hr: 2,
      gtDbi: 0,
      grDbi: 0,
      systemLossDb: 0,
      groundType: 'pec',
      permittivityEr: 15,
      polarization: 'vertical',
    },
    xMin: 10,
    xMax: 20000,
    yMin: -120,
    yMax: -10,
    probeD: 600,
  },
  {
    id: 'sub6-5g',
    name: '3.5 GHz Urban Microcell',
    summary: 'ht = 15 m · hr = 1.5 m · 33 dBm',
    params: {
      txPowerDbm: 33,
      freqMHz: 3500,
      ht: 15,
      hr: 1.5,
      gtDbi: 6,
      grDbi: 0,
      systemLossDb: 0,
      groundType: 'dielectric',
      permittivityEr: 15,
      polarization: 'vertical',
    },
    xMin: 10,
    xMax: 10000,
    yMin: -130,
    yMax: -20,
    probeD: 450,
  },
  {
    id: 'vhf-road',
    name: '150 MHz VHF Mobile Link',
    summary: 'ht = 30 m · hr = 1.8 m · 43 dBm',
    params: {
      txPowerDbm: 43,
      freqMHz: 150,
      ht: 30,
      hr: 1.8,
      gtDbi: 2.15,
      grDbi: 2.15,
      systemLossDb: 0,
      groundType: 'pec',
      permittivityEr: 12,
      polarization: 'horizontal',
    },
    xMin: 10,
    xMax: 10000,
    yMin: -100,
    yMax: 10,
    probeD: 250,
  },
  {
    id: 'wifi-campus',
    name: '2.4 GHz Outdoor Wi-Fi',
    summary: 'ht = 6 m · hr = 1.5 m · 20 dBm',
    params: {
      txPowerDbm: 20,
      freqMHz: 2400,
      ht: 6,
      hr: 1.5,
      gtDbi: 5,
      grDbi: 2,
      systemLossDb: 1,
      groundType: 'dielectric',
      permittivityEr: 10,
      polarization: 'horizontal',
    },
    xMin: 2,
    xMax: 2000,
    yMin: -120,
    yMax: -20,
    probeD: 120,
  },
];

export function dbmToWatts(dbm: number): number {
  return Math.pow(10, (dbm - 30) / 10);
}

export function wattsToDbm(watts: number): number {
  if (watts <= 0) return -300;
  return 10 * Math.log10(watts) + 30;
}

export function dbToLinear(db: number): number {
  return Math.pow(10, db / 10);
}

export function getCharacteristicDistances(params: TwoRayParams): TwoRayCharacteristicDistances {
  const freqHz = Math.max(params.freqMHz, 0.001) * 1e6;
  const wavelength = SPEED_OF_LIGHT / freqHz;
  const crossoverDc = (4 * Math.PI * params.ht * params.hr) / wavelength;
  const lastPeakD = (4 * params.ht * params.hr) / wavelength;
  return {
    wavelength,
    crossoverDc,
    lastPeakD,
    nearFieldBreakD: Math.max(params.ht, params.hr),
  };
}

export function computeReflectionCoefficient(
  grazingAngleRad: number,
  groundType: GroundModelType,
  permittivityEr: number,
  polarization: PolarizationType
): { re: number; im: number; mag: number; phaseDeg: number } {
  if (groundType === 'pec') {
    return { re: -1, im: 0, mag: 1, phaseDeg: 180 };
  }

  const sinTheta = Math.sin(grazingAngleRad);
  const cosTheta = Math.cos(grazingAngleRad);
  const cos2 = cosTheta * cosTheta;
  const er = Math.max(permittivityEr, 1.0);
  const underRoot = er - cos2;

  // Real dielectric ground (er >= 1 >= cos^2(theta) => underRoot >= 0)
  const rootVal = Math.sqrt(Math.max(0, underRoot));
  let gamma: number;

  if (polarization === 'horizontal') {
    gamma = (sinTheta - rootVal) / (sinTheta + rootVal);
  } else {
    gamma = (er * sinTheta - rootVal) / (er * sinTheta + rootVal);
  }

  const mag = Math.abs(gamma);
  const phaseDeg = gamma < 0 ? 180 : 0;
  return { re: gamma, im: 0, mag, phaseDeg };
}

export function evaluateTwoRayAtDistance(dInput: number, params: TwoRayParams): TwoRaySample {
  const d = Math.max(dInput, 0.01);
  const freqHz = Math.max(params.freqMHz, 0.001) * 1e6;
  const wavelength = SPEED_OF_LIGHT / freqHz;

  const dLos = Math.sqrt(d * d + Math.pow(params.ht - params.hr, 2));
  const dRef = Math.sqrt(d * d + Math.pow(params.ht + params.hr, 2));
  const deltaD = dRef - dLos;
  const deltaDApprox = (2 * params.ht * params.hr) / d;

  const deltaPhiRad = (2 * Math.PI * deltaD) / wavelength;
  const wrappedRad = ((deltaPhiRad % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const deltaPhiWrappedDeg = (wrappedRad * 180) / Math.PI;

  const reflectionPointX = (d * params.ht) / Math.max(params.ht + params.hr, 0.001);
  const grazingAngleRad = Math.atan2(params.ht + params.hr, d);
  const grazingAngleDeg = (grazingAngleRad * 180) / Math.PI;

  const gamma = computeReflectionCoefficient(
    grazingAngleRad,
    params.groundType,
    params.permittivityEr,
    params.polarization
  );

  // Complex phasor sum: 1/d_los + Gamma * exp(-j * deltaPhi) / d_ref
  const eLosRe = 1 / dLos;
  const eRefBase = 1 / dRef;
  // Gamma * exp(-j * deltaPhi) = (gamma.re + j*gamma.im) * (cos(deltaPhi) - j*sin(deltaPhi))
  const cosP = Math.cos(deltaPhiRad);
  const sinP = Math.sin(deltaPhiRad);
  const eRefRe = eRefBase * (gamma.re * cosP + gamma.im * sinP);
  const eRefIm = eRefBase * (gamma.im * cosP - gamma.re * sinP);

  const eTotRe = eLosRe + eRefRe;
  const eTotIm = eRefIm;
  const eTotMagSq = eTotRe * eTotRe + eTotIm * eTotIm;
  const eTotalMag = Math.sqrt(eTotMagSq);

  const ptWatts = dbmToWatts(params.txPowerDbm);
  const gt = dbToLinear(params.gtDbi);
  const gr = dbToLinear(params.grDbi);
  const loss = dbToLinear(Math.max(params.systemLossDb, 0));

  const friisFactor = Math.pow(wavelength / (4 * Math.PI), 2);
  const prExactWatts = Math.max(ptWatts * gt * gr * friisFactor * eTotMagSq / loss, 1e-30);
  const prExactDbm = wattsToDbm(prExactWatts);
  const prExactMw = prExactWatts * 1000;

  // Asymptotic d^-4 approximation: P_r = P_t * G_t * G_r * (h_t^2 * h_r^2) / (d^4 * L)
  const prApproxWatts = Math.max(
    (ptWatts * gt * gr * Math.pow(params.ht, 2) * Math.pow(params.hr, 2)) / (Math.pow(d, 4) * loss),
    1e-30
  );
  const prApproxDbm = wattsToDbm(prApproxWatts);

  // Free-Space Path Loss (Friis) along d_los (or d): P_r = P_t * G_t * G_r * (lambda / (4*pi*d))^2 / L
  const prFsplWatts = Math.max((ptWatts * gt * gr * friisFactor) / (dLos * dLos * loss), 1e-30);
  const prFsplDbm = wattsToDbm(prFsplWatts);

  const eirpPlusGainDbm = params.txPowerDbm + params.gtDbi + params.grDbi - params.systemLossDb;
  const pathLossExactDb = eirpPlusGainDbm - prExactDbm;
  const pathLossApproxDb = eirpPlusGainDbm - prApproxDbm;
  const pathLossFsplDb = eirpPlusGainDbm - prFsplDbm;

  return {
    d,
    dLos,
    dRef,
    deltaD,
    deltaDApprox,
    deltaPhiRad,
    deltaPhiWrappedDeg,
    reflectionPointX,
    grazingAngleDeg,
    gammaRe: gamma.re,
    gammaIm: gamma.im,
    gammaMag: gamma.mag,
    gammaPhaseDeg: gamma.phaseDeg,
    eDirectMag: eLosRe,
    eReflectedMag: gamma.mag * eRefBase,
    eTotalMag,
    prExactDbm,
    prExactMw,
    prApproxDbm,
    prFsplDbm,
    pathLossExactDb,
    pathLossApproxDb,
    pathLossFsplDb,
  };
}

export interface InterferenceExtremum {
  d: number;
  type: 'null' | 'peak';
  order: number;
  prDbm: number;
}

/**
 * Generates exact constructive peaks and destructive nulls within [xMin, xMax]
 * using the exact path difference equation d_ref - d_los = m * (lambda / 2).
 */
export function findInterferenceExtrema(
  params: TwoRayParams,
  xMin: number,
  xMax: number
): InterferenceExtremum[] {
  const { wavelength } = getCharacteristicDistances(params);
  const results: InterferenceExtremum[] = [];
  const maxDeltaD = Math.sqrt(xMin * xMin + Math.pow(params.ht + params.hr, 2)) -
    Math.sqrt(xMin * xMin + Math.pow(params.ht - params.hr, 2));

  // Maximum integer m such that m * (lambda / 2) <= maxDeltaD
  const maxM = Math.min(Math.floor((2 * maxDeltaD) / wavelength), 80);

  for (let m = 1; m <= maxM; m++) {
    const targetDelta = (m * wavelength) / 2;
    // Solve sqrt(d^2 + (ht+hr)^2) - sqrt(d^2 + (ht-hr)^2) = targetDelta via binary search
    let lo = 0.05;
    let hi = xMax * 2;
    for (let iter = 0; iter < 42; iter++) {
      const mid = 0.5 * (lo + hi);
      const val =
        Math.sqrt(mid * mid + Math.pow(params.ht + params.hr, 2)) -
        Math.sqrt(mid * mid + Math.pow(params.ht - params.hr, 2));
      if (val > targetDelta) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const dSol = 0.5 * (lo + hi);
    if (dSol >= xMin && dSol <= xMax) {
      const sample = evaluateTwoRayAtDistance(dSol, params);
      // When Gamma < 0 (e.g. PEC -1), even m => deltaPhi = 2*pi*k => destructive null!
      // odd m => deltaPhi = pi*(2k+1) => constructive peak!
      const isNegativeGamma = sample.gammaRe < 0;
      const isNull = isNegativeGamma ? m % 2 === 0 : m % 2 === 1;
      results.push({
        d: dSol,
        type: isNull ? 'null' : 'peak',
        order: m,
        prDbm: sample.prExactDbm,
      });
    }
  }

  return results.sort((a, b) => a.d - b.d);
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(meters >= 10000 ? 1 : 2)} km`;
  }
  if (meters >= 100) {
    return `${meters.toFixed(1)} m`;
  }
  if (meters >= 10) {
    return `${meters.toFixed(2)} m`;
  }
  return `${meters.toFixed(3)} m`;
}

export function formatPowerWatts(watts: number): string {
  if (watts >= 1) return `${watts.toFixed(3)} W`;
  if (watts >= 1e-3) return `${(watts * 1e3).toFixed(3)} mW`;
  if (watts >= 1e-6) return `${(watts * 1e6).toFixed(3)} µW`;
  if (watts >= 1e-9) return `${(watts * 1e9).toFixed(3)} nW`;
  if (watts >= 1e-12) return `${(watts * 1e12).toFixed(3)} pW`;
  return `${watts.toExponential(2)} W`;
}
