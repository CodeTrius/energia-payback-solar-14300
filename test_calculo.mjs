import test from "node:test";
import assert from "node:assert/strict";
import { calculateSolar14300, getFioBRatio } from "./calculo.js";

test("Fio B transition and scenario assumption after 2028", () => {
  assert.equal(getFioBRatio(2023, "GD2"), 0.15);
  assert.equal(getFioBRatio(2025, "GD2"), 0.45);
  assert.equal(getFioBRatio(2026, "GD2"), 0.60);
  assert.equal(getFioBRatio(2028, "GD2"), 0.90);
  assert.equal(getFioBRatio(2030, "GD2"), 1.00);
  assert.equal(getFioBRatio(2026, "GD1"), 0);
});

test("GD2 has longer payback and lower NPV than legacy GD1", () => {
  const { gd2, gd1 } = calculateSolar14300({
    monthlyConsumptionKwh: 600,
    tariffBrl: 0.95,
    fioBSharePct: 30,
    entryYear: 2026,
    simultaneityPct: 25
  });
  assert.ok(gd2.kwp > 2 && gd2.kwp < 10);
  assert.ok(gd2.simplePayback !== null && gd2.simplePayback < 10);
  assert.ok(gd2.simplePayback >= gd1.simplePayback);
  assert.ok(gd2.npv < gd1.npv);
  assert.equal(gd2.years.length, 25);
});

test("TIR fora do intervalo de busca não é arredondada para 200%", () => {
  const {gd1, gd2} = calculateSolar14300({capexPerKwp:1});
  assert.equal(gd1.irrPct,null);
  assert.equal(gd2.irrPct,null);
});
