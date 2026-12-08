export const FIO_B_SCHEDULE = {
  2023: 0.15,
  2024: 0.30,
  2025: 0.45,
  2026: 0.60,
  2027: 0.75,
  2028: 0.90
};

export function getFioBRatio(year, regime = "GD2") {
  if (regime === "GD1") return 0;
  if (year <= 2022) return 0;
  // Premissa do cenário, não previsão da regra tarifária do art. 17.
  if (year >= 2029) return 1.0;
  return FIO_B_SCHEDULE[year] ?? 1.0;
}

export const AVAIL_COST_KWH = {
  mono: 30,
  bi: 50,
  tri: 100
};

function computeIrr(cashflows) {
  let lo = -0.5;
  let hi = 2.0;
  const npvAt = (r) => cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + r, t), 0);
  const atLo = npvAt(lo);
  const atHi = npvAt(hi);
  if (!Number.isFinite(atLo) || !Number.isFinite(atHi)) return null;
  if (atLo === 0) return lo * 100;
  if (atHi === 0) return hi * 100;
  if (atLo < 0 || atHi > 0) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (npvAt(mid) > 0) lo = mid;
    else hi = mid;
  }
  return ((lo + hi) / 2) * 100;
}

function runScenario(params, regimeOverride) {
  const {
    monthlyConsumptionKwh = 550,
    tariffBrl = 0.92,
    fioBSharePct = 28,
    entryYear = 2026,
    connectionType = "bi",
    simultaneityPct = 30,
    hsp = 5.1,
    pr = 0.80,
    capexPerKwp = 3200,
    degradationPct = 0.6,
    tariffInflationPct = 6.0,
    discountRatePct = 10.0,
    omPct = 0.8,
    inverterSwapYear = 12,
    inverterSwapPct = 18
  } = params;

  const availKwh = AVAIL_COST_KWH[connectionType] ?? 50;
  const netTargetMonthlyKwh = Math.max(50, monthlyConsumptionKwh - availKwh);
  const kwp = netTargetMonthlyKwh / (30.4375 * hsp * pr);
  const capexTotal = kwp * capexPerKwp;
  const annualGenYear1 = kwp * hsp * 365 * pr;

  const simult = Math.max(0, Math.min(1, simultaneityPct / 100));
  const fioBFraction = Math.max(0, Math.min(1, fioBSharePct / 100));
  const deg = degradationPct / 100;
  const infl = tariffInflationPct / 100;
  const tma = discountRatePct / 100;

  const cashflows = [-capexTotal];
  const years = [];
  let cumSimple = -capexTotal;
  let cumDisc = -capexTotal;
  let simplePayback = null;
  let discPayback = null;
  let totalGen25 = 0;
  let totalDiscountedCosts = capexTotal;
  let totalDiscountedGen = 0;

  for (let y = 1; y <= 25; y++) {
    const calYear = entryYear + y - 1;
    const fioBProg = getFioBRatio(calYear, regimeOverride);
    const tariffY = tariffBrl * Math.pow(1 + infl, y - 1);
    const genY = annualGenYear1 * Math.pow(1 - deg, y - 1);
    const consY = monthlyConsumptionKwh * 12;

    const selfConsumed = Math.min(consY, genY * simult);
    const injected = Math.max(0, genY - selfConsumed);
    const remainingDemand = Math.max(0, consY - selfConsumed);
    const compensated = Math.min(injected, remainingDemand);
    const uncompensatedGrid = Math.max(0, remainingDemand - compensated);

    const billWithoutSolar = Math.max(consY, availKwh * 12) * tariffY;
    const fioBCost = compensated * tariffY * fioBFraction * fioBProg;
    const energyBill = uncompensatedGrid * tariffY;
    const minBill = availKwh * 12 * tariffY;

    const billWithSolar = Math.max(minBill, energyBill + fioBCost) + (regimeOverride === "GD2" && energyBill + fioBCost < minBill ? 0 : 0);
    // In GD2, availability cost covers minimum or excess; Fio B applies on compensated energy
    const effectiveBillWithSolar = regimeOverride === "GD1"
      ? Math.max(minBill, energyBill)
      : Math.max(minBill, energyBill) + fioBCost;

    const grossSavings = Math.max(0, billWithoutSolar - effectiveBillWithSolar);
    const omCost = capexTotal * (omPct / 100) * Math.pow(1 + 0.04, y - 1);
    const invCost = y === inverterSwapYear ? capexTotal * (inverterSwapPct / 100) : 0;
    const netCf = grossSavings - omCost - invCost;

    const prevSimple = cumSimple;
    cumSimple += netCf;
    if (simplePayback === null && cumSimple >= 0 && netCf > 0) {
      simplePayback = (y - 1) + Math.abs(prevSimple) / netCf;
    }

    const discCf = netCf / Math.pow(1 + tma, y);
    const prevDisc = cumDisc;
    cumDisc += discCf;
    if (discPayback === null && cumDisc >= 0 && discCf > 0) {
      discPayback = (y - 1) + Math.abs(prevDisc) / discCf;
    }

    totalGen25 += genY;
    totalDiscountedCosts += (omCost + invCost) / Math.pow(1 + tma, y);
    totalDiscountedGen += genY / Math.pow(1 + tma, y);
    cashflows.push(netCf);

    years.push({
      yearIndex: y,
      calendarYear: calYear,
      fioBProgPct: Math.round(fioBProg * 100),
      genKwh: Math.round(genY),
      tariff: Number(tariffY.toFixed(3)),
      grossSavings: Number(grossSavings.toFixed(2)),
      fioBCost: Number(fioBCost.toFixed(2)),
      omAndInv: Number((omCost + invCost).toFixed(2)),
      netCf: Number(netCf.toFixed(2)),
      cumSimple: Number(cumSimple.toFixed(2)),
      cumDisc: Number(cumDisc.toFixed(2))
    });
  }

  return {
    kwp: Number(kwp.toFixed(2)),
    capexTotal: Number(capexTotal.toFixed(2)),
    annualGenYear1: Math.round(annualGenYear1),
    firstYearSavings: years[0].grossSavings,
    simplePayback: simplePayback !== null ? Number(simplePayback.toFixed(2)) : null,
    discPayback: discPayback !== null ? Number(discPayback.toFixed(2)) : null,
    npv: Number(cumDisc.toFixed(2)),
    irrPct: (() => { const r = computeIrr(cashflows); return r !== null ? Number(r.toFixed(2)) : null; })(),
    lcoe: Number((totalDiscountedCosts / Math.max(1, totalDiscountedGen)).toFixed(3)),
    totalNet25: Number(cumSimple.toFixed(2)),
    totalGen25: Math.round(totalGen25),
    years
  };
}

export function calculateSolar14300(params = {}) {
  const gd2 = runScenario(params, "GD2");
  const gd1 = runScenario(params, "GD1");
  return { gd2, gd1 };
}
