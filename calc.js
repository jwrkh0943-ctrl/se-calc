/* se-calc engine — ISK-skatt 2026 vs 2027. All values in SEK. */
(function (g) {
  'use strict';

  var RATES = {
    free: 300000,          // skattefri grundnivå fr.o.m. 2026 (ISK + KF + PEPP)
    shablon2025: 0.0296,   // statslåneränta 2024-11-30 1,96 % + 1 p.p.
    shablon2026: 0.0355,   // statslåneränta 2025-11-30 2,55 % + 1 p.p.
    shablon2027: 0.0388,   // statslåneränta 2026-11-26 2,88 % + 1 p.p.
    taxRate: 0.30
  };

  function floor0(v) { return Math.floor(v + 1e-9); }
  function round0(v) { return Math.round(v + 1e-9); }

  function taxFor(capital, shablon) {
    var base = Math.max(0, capital - RATES.free);
    var income = floor0(base * shablon);
    var tax = round0(income * RATES.taxRate);
    return { base: base, shablon: shablon, income: income, tax: tax };
  }

  function calc(o) {
    o = o || {};
    var capital = Math.max(0, +o.capital || 0);
    var t26 = taxFor(capital, RATES.shablon2026);
    var t27 = taxFor(capital, RATES.shablon2027);
    var diff = t27.tax - t26.tax;

    return {
      capital: capital,
      free: RATES.free,
      base: t26.base,
      income2026: t26.income, tax2026: t26.tax,
      income2027: t27.income, tax2027: t27.tax,
      diff: diff,
      diffPct: t26.tax > 0 ? diff / t26.tax : null,
      eff2026: capital > 0 ? t26.tax / capital : 0,
      eff2027: capital > 0 ? t27.tax / capital : 0,
      per100k2026: 100000 * RATES.shablon2026 * RATES.taxRate,
      per100k2027: 100000 * RATES.shablon2027 * RATES.taxRate,
      shablon2026: RATES.shablon2026,
      shablon2027: RATES.shablon2027,
      monthly2027: t27.tax / 12
    };
  }

  // Kapitalunderlag = (värde 1/1 + 1/4 + 1/7 + 1/10 + årets insättningar) / 4
  function fromQuarters(q1, q2, q3, q4, deposits) {
    var sum = (+q1 || 0) + (+q2 || 0) + (+q3 || 0) + (+q4 || 0) + (+deposits || 0);
    return floor0(sum / 4);
  }

  // Hur mycket av en insättning som räknas in i kapitalunderlaget, per kvartal
  function depositWeight(quarter) {
    var q = Math.max(1, Math.min(4, parseInt(quarter, 10) || 1));
    return (5 - q) / 4; // Q1 1,0 · Q2 0,75 · Q3 0,5 · Q4 0,25
  }

  // Jämförelse med aktie- och fondkonto: 30 % skatt på realiserad vinst
  function compareAF(o) {
    var capital = Math.max(0, +o.capital || 0);
    var ret = Math.max(0, +o.returnPct || 0) / 100;
    var isk = taxFor(capital, RATES.shablon2027).tax;
    var gain = capital * ret;
    var af = round0(gain * RATES.taxRate);
    return {
      capital: capital, returnPct: ret * 100,
      gain: gain, iskTax: isk, afTax: af,
      advantage: af - isk, // positivt = ISK billigare
      breakEvenReturn: capital > 0 ? (isk / (capital * RATES.taxRate)) * 100 : 0
    };
  }

  var api = {
    RATES: RATES, calc: calc, taxFor: taxFor, fromQuarters: fromQuarters,
    depositWeight: depositWeight, compareAF: compareAF, floor0: floor0, round0: round0
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; }
  g.SECalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
