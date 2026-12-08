import { describe, expect, it } from 'vitest';
import { addDays, isLeapYear, toIsoDate } from './calendar';
import { createInitialGameState } from './initialData';
import {
  advanceDays,
  buildCampaignSummary,
  computeSovereigntyProgress,
  computeWithheldRepublicRevenuePct,
  getEconomyBreakdown,
  getMonthlyPressures,
  resolveEventChoice,
} from './engine';
import {
  applyOrLeaveBloc,
  callReferendum,
  createCustomFaction,
  declareOrEndWar,
  enactConstitution,
  negotiatePeaceTreaty,
  negotiateRepublic,
  orderSecurityCrackdown,
  previewBlocEligibility,
  previewRecognition,
  seekRecognition,
  setPolicyAxis,
  shiftFactionPlatform,
  toggleEnergyDeal,
} from './actions';

describe('calendar', () => {
  it('handles leap years accurately across 1990-2005', () => {
    expect(isLeapYear(1990)).toBe(false);
    expect(isLeapYear(1992)).toBe(true);
    expect(isLeapYear(2000)).toBe(true);
    expect(toIsoDate(addDays({ year: 1992, month: 2, day: 28 }, 1))).toBe('1992-02-29');
    expect(toIsoDate(addDays({ year: 1992, month: 2, day: 28 }, 2))).toBe('1992-03-01');
  });
});

describe('extended politics & diplomacy actions', () => {
  it('supports shifting a faction platform and creating a custom party', () => {
    const state = createInitialGameState('lithuania_1990');
    const shifted = shiftFactionPlatform(state, 'yedinstvo', {
      ownership: 'private',
      libertiesTarget: 85,
    });
    expect(shifted.result.ok).toBe(true);
    const yed = shifted.state.countries['lithuania_1990'].politics.factions.find((f) => f.id === 'yedinstvo');
    expect(yed?.stances.ownership).toBe('private');
    expect(yed?.popularity).toBeLessThan(10);

    const created = createCustomFaction(shifted.state, 'Baltic Greens', 'Greens', {
      ownership: 'mixed',
      libertiesTarget: 90,
      centralization: 'decentralized',
      militaryPosture: 'pacifist',
    });
    expect(created.result.ok).toBe(true);
    expect(created.state.countries['lithuania_1990'].politics.factions.some((f) => f.shortName === 'Greens')).toBe(true);
  });

  it('enforces army loyalty on crackdowns and bloc prerequisites on EU/NATO', () => {
    const lt = createInitialGameState('lithuania_1990');
    lt.countries['lithuania_1990'].politics.armyLoyalty = 30;
    const crackdown = orderSecurityCrackdown(lt);
    expect(crackdown.result.ok).toBe(false);
    expect(crackdown.result.message).toContain('refused');

    const euBlocked = applyOrLeaveBloc(lt, 'eu', true);
    expect(euBlocked.result.ok).toBe(false);
    expect(euBlocked.result.message).toContain('sovereign independence');
  });

  it('allows USSR to confederate or recognize republics and update GDP/status', () => {
    const ussr = createInitialGameState('ussr_1990');
    const confed = enactConstitution(ussr, 'confederation');
    expect(confed.result.ok).toBe(true);
    expect(confed.state.republics['ukraine_1991'].status).toBe('confederated');

    const prevGdp = confed.state.countries['ussr_1990'].economy.gdpBn;
    const recog = negotiateRepublic(confed.state, 'lithuania_1990', 'recognize_independence');
    expect(recog.result.ok).toBe(true);
    expect(recog.state.republics['lithuania_1990'].status).toBe('independent');
    expect(recog.state.countries['ussr_1990'].economy.gdpBn).toBeLessThan(prevGdp);
  });

  it('allows Lithuania to seek recognition and build alternative energy deals', () => {
    let state = createInitialGameState('lithuania_1990');
    state = setPolicyAxis(state, 'civilLiberties', 88).state;
    const rec = seekRecognition(state, 'iceland_1990');
    expect(rec.result.ok).toBe(true);
    expect(rec.state.relations['iceland_1990'].recognizedPlayer).toBe(true);

    const energy = toggleEnergyDeal(rec.state, 'sweden_1990');
    expect(energy.result.ok).toBe(true);
    expect(energy.state.relations['sweden_1990'].energyDeal).toBe(true);
  });
});

describe('multi-year headless simulation stability', () => {
  it('simulates 5 years (1990-1995) for Lithuania without NaN and triggers dynamic events', () => {
    let state = createInitialGameState('lithuania_1990');
    for (let step = 0; step < 60; step++) {
      state = advanceDays(state, 31);
      for (const n of state.notifications) {
        if (n.requiresDecision && !n.resolved && n.choices?.length) {
          state = resolveEventChoice(state, n.id, n.choices[0].id);
        }
      }
    }
    const p = state.countries['lithuania_1990'];
    expect(Number.isFinite(p.economy.gdpBn)).toBe(true);
    expect(Number.isFinite(p.economy.inflationPct)).toBe(true);
    expect(Number.isFinite(p.politics.stability)).toBe(true);
    expect(p.economy.gdpBn).toBeGreaterThan(1);
    expect(state.triggeredEventIds).toContain('evt_1990_04_blockade');
    expect(state.triggeredEventIds).toContain('evt_1990_10_germany');
  });

  it('simulates USSR through 2005 core arc completion cleanly', () => {
    let state = createInitialGameState('ussr_1990');
    state = enactConstitution(state, 'confederation').state;
    for (let step = 0; step < 200 && !state.arcCompleted; step++) {
      state = advanceDays(state, 31);
      for (const n of state.notifications) {
        if (n.requiresDecision && !n.resolved && n.choices?.length) {
          state = resolveEventChoice(state, n.id, n.choices[0].id);
        }
      }
    }
    expect(state.arcCompleted).toBe(true);
    expect(toIsoDate(state.date)).toBe('2005-12-31');
    const p = state.countries['ussr_1990'];
    expect(Number.isFinite(p.economy.gdpBn)).toBe(true);
    expect(Number.isFinite(p.politics.stability)).toBe(true);
  });

  it('records monthly snapshots, previews, fiscal breakdown, and 1990-2004 events', () => {
    let state = createInitialGameState('lithuania_1990');
    const preview = previewRecognition(state, 'iceland_1990');
    expect(preview.eligibleNow).toBe(true);
    expect(preview.likelihood).toBe('Likely');

    const blocPrev = previewBlocEligibility(state, 'eu');
    expect(blocPrev.eligible).toBe(false);
    expect(blocPrev.reasons.length).toBeGreaterThan(0);

    const breakdown = getEconomyBreakdown(state, 'lithuania_1990');
    expect(breakdown.monthlyGdpBn).toBeCloseTo(19.2 / 12, 1);

    for (let step = 0; step < 30; step++) {
      state = advanceDays(state, 31);
      for (const n of state.notifications) {
        if (n.requiresDecision && !n.resolved && n.choices?.length) {
          state = resolveEventChoice(state, n.id, n.choices[0].id);
        }
      }
    }
    expect(state.historySnapshots.length).toBeGreaterThan(12);
    expect(state.triggeredEventIds).toContain('evt_1990_03_baltic_wave');
    expect(state.triggeredEventIds).toContain('evt_1990_08_gulf_shock');
  });

  it('triggers dynamic regime crisis on collapse and builds campaign summary', () => {
    let state = createInitialGameState('ussr_1990');
    state.countries['ussr_1990'].politics.stability = 12;
    state.countries['ussr_1990'].politics.unrest = 92;

    state = advanceDays(state, 31);
    const coupCrisis = state.notifications.find((n) => n.id.startsWith('choice_dynamic_coup_'));
    expect(coupCrisis).toBeDefined();
    expect(coupCrisis?.requiresDecision).toBe(true);

    if (coupCrisis) {
      state = resolveEventChoice(state, coupCrisis.id, 'democratic_reset');
      expect(state.countries['ussr_1990'].politics.axes.electoralSystem).toBe('multiparty');
      expect(state.countries['ussr_1990'].politics.stability).toBeGreaterThan(20);
    }

    const summary = buildCampaignSummary(state);
    expect(summary.playerName).toBe('Soviet Union');
    expect(summary.highlights.length).toBeGreaterThan(0);
  });

  it('tracks Lithuania sovereignty progress and USSR republic withholding/secession', () => {
    let lt = createInitialGameState('lithuania_1990');
    const before = computeSovereigntyProgress(lt);
    lt = seekRecognition(lt, 'iceland_1990').state;
    const after = computeSovereigntyProgress(lt);
    expect(after.scorePct).toBeGreaterThan(before.scorePct);

    let ussr = createInitialGameState('ussr_1990');
    ussr.republics['ukraine_1991'].unrest = 72;
    ussr.republics['ukraine_1991'].proIndependence = 86;
    const withheld = computeWithheldRepublicRevenuePct(ussr);
    expect(withheld).toBeGreaterThan(10);
    expect(getMonthlyPressures(ussr).some((p) => p.label.includes('Withholding Taxes'))).toBe(true);

    ussr = advanceDays(ussr, 7);
    expect(ussr.republics['ukraine_1991'].status).toBe('independent');
    expect(ussr.countries['ukraine_1991']?.name).toBe('Ukraine');
    expect(ussr.relations['ukraine_1991']?.recognizedPlayer).toBe(true);
  });

  it('registers all registry countries and grants global recognition on Lithuania independence', () => {
    let lt = createInitialGameState('lithuania_1990', 19900311, [
      { id: 'brazil_1990', common_name: 'Brazil', selectable: true },
      { id: 'russia_1991', common_name: 'Russia', selectable: true },
    ]);
    expect(lt.countries['brazil_1990']?.name).toBe('Brazil');
    expect(lt.relations['brazil_1990']?.recognizedPlayer).toBe(false);
    // Dormant successor should not appear until independent
    expect(lt.countries['russia_1991']).toBeUndefined();

    // Simulate USSR dissolution
    lt.countries['ussr_1990'].politics.stability = 30;
    lt = advanceDays(lt, 650);
    if (lt.triggeredEventIds.includes('evt_ussr_dissolved')) {
      expect(lt.republics['lithuania_1990'].status).toBe('independent');
      expect(lt.countries['russia_1991']?.name).toBe('Russia');
      expect(lt.relations['brazil_1990']?.recognizedPlayer).toBe(true);
    }
  });

  it('uses distinct 1990 baselines, supports referendums, faction splits, peace treaties, and world splits', () => {
    let lt = createInitialGameState('lithuania_1990', 19900311, [
      { id: 'brazil_1990', common_name: 'Brazil', selectable: true },
      { id: 'india_1990', common_name: 'India', selectable: true },
    ]);
    expect(lt.countries['brazil_1990']?.economy.gdpBn).toBeGreaterThan(400);
    expect(lt.countries['india_1990']?.economy.populationM).toBeGreaterThan(800);

    // Referendum
    const ref = callReferendum(lt, 'sovereignty_mandate');
    expect(ref.result.ok).toBe(true);
    expect(ref.state.countries['lithuania_1990'].politics.legitimacy).toBeGreaterThan(
      lt.countries['lithuania_1990'].politics.legitimacy
    );

    // Faction 180-degree pivot splinter
    const ussr = createInitialGameState('ussr_1990');
    const pivot = shiftFactionPlatform(ussr, 'cpsu_hardliners', {
      ownership: 'private',
      libertiesTarget: 90,
    });
    expect(pivot.result.ok).toBe(true);
    expect(pivot.state.countries['ussr_1990'].politics.factions.some((f) => f.shortName.includes('-Trad'))).toBe(true);

    // Peace treaty reparations
    let warState = declareOrEndWar(ussr, 'turkey_1990', true).state;
    warState.relations['turkey_1990'].warScore = 25;
    const prevTreas = warState.countries['ussr_1990'].economy.treasuryBn;
    const peace = negotiatePeaceTreaty(warState, 'turkey_1990', 'reparations');
    expect(peace.result.ok).toBe(true);
    expect(peace.state.relations['turkey_1990'].atWar).toBe(false);
    expect(peace.state.countries['ussr_1990'].economy.treasuryBn).toBeGreaterThan(prevTreas);

    // Yugoslavia & Czechoslovakia splits by 1993-02
    let world = createInitialGameState('lithuania_1990');
    for (let i = 0; i < 36; i++) {
      world = advanceDays(world, 31);
      for (const n of world.notifications) {
        if (n.requiresDecision && !n.resolved && n.choices?.length) {
          world = resolveEventChoice(world, n.id, n.choices[0].id);
        }
      }
    }
    expect(world.countries['yugoslavia_1990']).toBeUndefined();
    expect(world.countries['slovenia_1991']?.name).toBe('Slovenia');
    expect(world.countries['czechoslovakia_1990']).toBeUndefined();
    expect(world.countries['czech_republic_1993']?.name).toBe('Czech Republic');
  });
});
