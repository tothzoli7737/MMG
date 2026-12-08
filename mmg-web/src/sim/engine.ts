import { addDays, compareDates, CORE_ARC_END_DATE, toIsoDate } from './calendar';
import { gradeFromScore, makeDefaultTier1Country, makeRelation } from './initialData';
import type {
  ActivePressure,
  CampaignSummary,
  CountrySimState,
  EconomyBreakdown,
  GameState,
  NotificationCategory,
  SimNotification,
  SovietRepublicState,
  SovereigntyProgress,
} from './types';

const CLEAN_SUCCESSOR_NAMES: Record<string, string> = {
  russia_1991: 'Russia',
  ukraine_1991: 'Ukraine',
  belarus_1991: 'Belarus',
  moldova_1991: 'Moldova',
  georgia_1991: 'Georgia',
  armenia_1991: 'Armenia',
  azerbaijan_1991: 'Azerbaijan',
  kazakhstan_1991: 'Kazakhstan',
  uzbekistan_1991: 'Uzbekistan',
  turkmenistan_1991: 'Turkmenistan',
  tajikistan_1991: 'Tajikistan',
  kyrgyzstan_1991: 'Kyrgyzstan',
  estonia_1991: 'Estonia',
  latvia_1991: 'Latvia',
};

export function grantGlobalIndependenceRecognition(state: GameState): void {
  if (state.playerId !== 'lithuania_1990') return;
  const lt = state.countries['lithuania_1990'];
  for (const rel of Object.values(state.relations)) {
    if (!rel.atWar && !rel.recognizedPlayer) {
      rel.recognizedPlayer = true;
      rel.stance = clamp(rel.stance + 12, -100, 100);
    }
  }
  if (lt) {
    lt.politics.legitimacy = clamp(lt.politics.legitimacy + 12, 0, 100);
    lt.politics.stability = clamp(lt.politics.stability + 6, 0, 100);
  }
}

export function activateSuccessorCountry(state: GameState, rep: SovietRepublicState): void {
  if (rep.id === 'lithuania_1990') {
    grantGlobalIndependenceRecognition(state);
    return;
  }
  if (state.playerId === 'ussr_1990' && rep.id === 'russia_1991') {
    return;
  }
  const cleanName = CLEAN_SUCCESSOR_NAMES[rep.id] ?? rep.name;
  if (!state.countries[rep.id]) {
    const estGdp = Math.max(2, Number(((2660 * rep.gdpSharePct) / 100).toFixed(1)));
    state.countries[rep.id] = makeDefaultTier1Country(rep.id, cleanName, {
      gdpBn: estGdp,
      popM: rep.populationM,
      growth: -6.0,
      inflation: 35.0,
      unemp: 5.5,
      debtBn: Number((estGdp * 0.25).toFixed(1)),
      power: rep.id === 'russia_1991' ? 78 : rep.id === 'ukraine_1991' ? 52 : 24,
      nuclear: rep.id === 'russia_1991',
      liberties: rep.isBaltic ? 76 : 52,
      ownership: 'mixed',
      blocs: [],
      infraScore: rep.isBaltic ? 56 : 48,
    });
  }
  if (!state.relations[rep.id]) {
    const baseStance = rep.isBaltic && state.playerId === 'lithuania_1990' ? 72 : 20;
    state.relations[rep.id] = makeRelation(rep.id, baseStance, {
      recognizedPlayer: true,
      tradePact: rep.isBaltic && state.playerId === 'lithuania_1990',
    });
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function nextRandom(state: GameState): number {
  let t = (state.rngState + 0x6d2b79f5) | 0;
  state.rngState = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function pushNotification(
  state: GameState,
  notif: Omit<SimNotification, 'dayCount' | 'date'>
): void {
  const full: SimNotification = {
    ...notif,
    dayCount: state.dayCount,
    date: { ...state.date },
  };
  state.notifications.unshift(full);
  if (state.notifications.length > 150) {
    state.notifications.length = 150;
  }
  state.historyLog.unshift({
    dayCount: state.dayCount,
    date: { ...state.date },
    category: notif.category,
    summary: notif.title,
  });
  if (state.historyLog.length > 250) {
    state.historyLog.length = 250;
  }
}

function runWeeklyTick(state: GameState): void {
  const player = state.countries[state.playerId];

  // Political capital slowly regenerates weekly (+1 to +2)
  const capGain = player.politics.stability >= 50 ? 1.5 : 0.75;
  player.politics.politicalCapital = clamp(player.politics.politicalCapital + capGain, 0, 100);

  // Republic dynamics (relevant in both USSR and Lithuania campaigns)
  const ussr = state.countries['ussr_1990'];
  const ussrWeak = ussr ? ussr.politics.stability < 45 || ussr.economy.goodsSupply < 45 : false;
  for (const rep of Object.values(state.republics)) {
    if (rep.status === 'independent') continue;
    if (rep.blockadedByMoscow) {
      rep.unrest = clamp(rep.unrest + 1.2, 0, 100);
      rep.proIndependence = clamp(rep.proIndependence + 0.9, 0, 100);
    } else if (rep.status === 'confederated') {
      rep.unrest = clamp(rep.unrest - 0.8, 0, 100);
    } else if (ussrWeak) {
      rep.unrest = clamp(rep.unrest + 1.0, 0, 100);
      rep.proIndependence = clamp(rep.proIndependence + 0.8, 0, 100);
    }
    if (rep.proIndependence >= 72 && rep.status === 'constituent' && ussrWeak) {
      rep.status = 'sovereignty_declared';
    }

    // Active republic secession when unrest & separatism boil over in USSR
    if (
      state.playerId === 'ussr_1990' &&
      rep.id !== 'lithuania_1990' &&
      rep.status !== 'confederated' &&
      rep.proIndependence >= 85 &&
      rep.unrest >= 65
    ) {
      rep.status = 'independent';
      rep.blockadedByMoscow = false;
      activateSuccessorCountry(state, rep);
      if (ussr) {
        ussr.economy.gdpBn = Number((ussr.economy.gdpBn * (1 - rep.gdpSharePct / 100)).toFixed(1));
        ussr.economy.populationM = Number(Math.max(10, ussr.economy.populationM - rep.populationM).toFixed(2));
        ussr.politics.stability = clamp(ussr.politics.stability - 5, 0, 100);
      }
      pushNotification(state, {
        id: `rep_secede_${rep.id}_${state.dayCount}`,
        title: `${rep.name} Secedes from the Union!`,
        body: `Ignored unrest and separatist momentum culminated in an independence referendum. ${rep.name} has broken away (-${rep.gdpSharePct}% GDP, -5 Stability).`,
        category: 'crisis',
        severity: 'critical',
        affectedIds: [rep.id, 'ussr_1990'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // Lithuania energy blockade impact
  if (state.playerId === 'lithuania_1990') {
    const ltRep = state.republics['lithuania_1990'];
    const ussrRel = state.relations['ussr_1990'];
    if ((ltRep?.blockadedByMoscow || ussrRel?.blockadeFromTarget) && !Object.values(state.relations).some((r) => r.targetId !== 'ussr_1990' && r.energyDeal)) {
      player.economy.energySupply = clamp(player.economy.energySupply - 2.2, 15, 100);
      player.economy.goodsSupply = clamp(player.economy.goodsSupply - 1.2, 20, 100);
    } else {
      const altEnergyCount = Object.values(state.relations).filter((r) => r.energyDeal).length;
      const targetEnergy = clamp(58 + altEnergyCount * 15, 45, 96);
      player.economy.energySupply += (targetEnergy - player.economy.energySupply) * 0.08;
    }
  }

  // Tier-1 diplomatic reactions
  for (const rel of Object.values(state.relations)) {
    const target = state.countries[rel.targetId];
    if (!target) continue;

    // Western democracies warm to high civil liberties and chill on crackdowns
    if (target.politics.axes.civilLiberties >= 75) {
      if (player.politics.axes.civilLiberties >= 70) {
        rel.stance = clamp(rel.stance + 0.25, -100, 100);
      } else if (player.politics.axes.civilLiberties < 35) {
        rel.stance = clamp(rel.stance - 0.5, -100, 100);
      }
    }

    // Automatic Lithuania recognition drift once conditions are ripe
    if (
      state.playerId === 'lithuania_1990' &&
      !rel.recognizedPlayer &&
      rel.targetId !== 'ussr_1990'
    ) {
      const ussrStab = ussr?.politics.stability ?? 50;
      const threshold = rel.targetId === 'iceland_1990' ? 54 : 68;
      if (rel.stance + (ussrStab < 36 ? 20 : 0) >= threshold && nextRandom(state) < 0.14) {
        rel.recognizedPlayer = true;
        player.politics.legitimacy = clamp(player.politics.legitimacy + 2, 0, 100);
        pushNotification(state, {
          id: `auto_recog_${rel.targetId}_${state.dayCount}`,
          title: `${target.name} Recognizes Lithuania`,
          body: `Following sustained diplomatic outreach and developments in Moscow, ${target.name} formally extended diplomatic recognition to Vilnius.`,
          category: 'diplomatic',
          severity: 'info',
          affectedIds: ['lithuania_1990', rel.targetId],
          requiresDecision: false,
          resolved: true,
        });
      }
    }

    // Active wars resolve weekly
    if (rel.atWar) {
      const playerScore =
        player.military.power * (player.military.readiness / 100) * (player.economy.energySupply / 100);
      const targetScore = target.military.power * (target.military.readiness / 100);
      const diff = clamp((playerScore - targetScore) * 0.15, -12, 12);
      rel.warScore = clamp(rel.warScore + diff, -100, 100);
      player.economy.treasuryBn = Number((player.economy.treasuryBn - Math.max(0.1, player.economy.gdpBn * 0.0015)).toFixed(2));
    }
  }
}

export function computeWithheldRepublicRevenuePct(state: GameState): number {
  if (state.playerId !== 'ussr_1990') return 0;
  let withheld = 0;
  for (const rep of Object.values(state.republics)) {
    if (rep.status === 'independent') continue;
    if (rep.unrest >= 60 || rep.status === 'breakaway_contested' || rep.blockadedByMoscow) {
      withheld += rep.gdpSharePct * 0.75;
    }
  }
  return Number(Math.min(55, withheld).toFixed(1));
}

export function getEconomyBreakdown(state: GameState, countryId = state.playerId): EconomyBreakdown {
  const c = state.countries[countryId];
  if (!c) {
    return {
      monthlyGdpBn: 0,
      revenueBn: 0,
      programSpendBn: 0,
      interestBn: 0,
      netBalanceBn: 0,
      withheldRevenuePct: 0,
    };
  }
  const eco = c.economy;
  const monthlyGdpBn = eco.gdpBn / 12;
  const withheldRevenuePct = countryId === 'ussr_1990' ? computeWithheldRepublicRevenuePct(state) : 0;
  const taxEfficiency = (eco.inDefault ? 0.8 : 0.92) * (1 - withheldRevenuePct / 100);
  const revenueBn = monthlyGdpBn * (eco.taxRatePct / 100) * taxEfficiency;
  const totalSpendPct =
    eco.budgets.servicesPct +
    eco.budgets.infraPct +
    eco.budgets.militaryPct +
    eco.budgets.subsidiesPct;
  const programSpendBn = monthlyGdpBn * (totalSpendPct / 100);
  const interestRateAnnual = eco.inDefault ? 0.14 : 0.06;
  const interestBn = (eco.debtBn * interestRateAnnual) / 12;
  const netBalanceBn = revenueBn - programSpendBn - interestBn;
  return {
    monthlyGdpBn: Number(monthlyGdpBn.toFixed(2)),
    revenueBn: Number(revenueBn.toFixed(2)),
    programSpendBn: Number(programSpendBn.toFixed(2)),
    interestBn: Number(interestBn.toFixed(2)),
    netBalanceBn: Number(netBalanceBn.toFixed(2)),
    withheldRevenuePct,
  };
}

function updateMacroEconomyMonthly(
  c: CountrySimState,
  tradeBonusPct: number,
  withheldRevenuePct = 0
): void {
  const eco = c.economy;
  const pol = c.politics;

  // Revenue vs expenses (monthly = 1/12 annual GDP)
  const monthlyGdp = eco.gdpBn / 12;
  const taxEfficiency = (eco.inDefault ? 0.8 : 0.92) * (1 - withheldRevenuePct / 100);
  const revenue = monthlyGdp * (eco.taxRatePct / 100) * taxEfficiency;
  const totalSpendPct =
    eco.budgets.servicesPct +
    eco.budgets.infraPct +
    eco.budgets.militaryPct +
    eco.budgets.subsidiesPct;
  const programSpend = monthlyGdp * (totalSpendPct / 100);
  const interestRateAnnual = eco.inDefault ? 0.14 : 0.06;
  const interestMonthly = (eco.debtBn * interestRateAnnual) / 12;

  const balance = revenue - programSpend - interestMonthly;
  eco.treasuryBn = Number((eco.treasuryBn + balance).toFixed(2));

  if (eco.treasuryBn < 0) {
    if (!eco.inDefault) {
      eco.debtBn = Number((eco.debtBn + Math.abs(eco.treasuryBn)).toFixed(2));
      eco.treasuryBn = 0;
    } else {
      eco.treasuryBn = 0;
      eco.goodsSupply = clamp(eco.goodsSupply - 3, 10, 100);
    }
  }

  // Default check
  const debtToGdp = eco.debtBn / Math.max(1, eco.gdpBn);
  if (!eco.inDefault && debtToGdp > 1.35 && balance < -monthlyGdp * 0.08) {
    eco.inDefault = true;
    pol.stability = clamp(pol.stability - 12, 0, 100);
    eco.inflationPct = clamp(eco.inflationPct + 14, 0, 500);
  }

  // Supply & infrastructure updates
  const infraInvestmentEffect = (eco.budgets.infraPct - 8) * 0.12;
  eco.infraScore = clamp(eco.infraScore + infraInvestmentEffect, 10, 99);
  eco.infraGrade = gradeFromScore(eco.infraScore);

  const subsidyGoodsEffect = eco.axesOverrideGoods ?? ((eco.budgets.subsidiesPct - 10) * 0.08);
  void subsidyGoodsEffect;
  const ownershipGoodsTarget =
    pol.axes.ownership === 'private' ? 84 : pol.axes.ownership === 'mixed' ? 74 : 52;
  eco.goodsSupply = clamp(
    eco.goodsSupply + (ownershipGoodsTarget - eco.goodsSupply) * 0.05 + tradeBonusPct * 0.4,
    15,
    100
  );

  // Growth formula
  const supplyFactor = ((eco.energySupply + eco.goodsSupply) / 2 - 60) * 0.08;
  const taxDrag = (eco.taxRatePct - 32) * -0.09;
  const infraFactor = (eco.infraScore - 50) * 0.04;
  const stabFactor = (pol.stability - 50) * 0.05;
  const defaultPenalty = eco.inDefault ? -3.5 : 0;
  const targetAnnualGrowth = clamp(
    1.8 + supplyFactor + taxDrag + infraFactor + stabFactor + tradeBonusPct + defaultPenalty,
    -18,
    12
  );
  eco.annualGrowthPct = Number((eco.annualGrowthPct * 0.7 + targetAnnualGrowth * 0.3).toFixed(2));
  eco.gdpBn = Number(Math.max(1, eco.gdpBn * (1 + eco.annualGrowthPct / 1200)).toFixed(2));

  // Inflation & unemployment
  const shortageInflation = Math.max(0, 62 - eco.goodsSupply) * 0.35;
  const deficitRatio = Math.max(0, -balance / Math.max(0.1, monthlyGdp));
  const targetInflation = clamp(2.5 + shortageInflation + deficitRatio * 18, 0.5, 250);
  eco.inflationPct = Number((eco.inflationPct * 0.8 + targetInflation * 0.2).toFixed(1));

  const targetUnemp =
    pol.axes.ownership === 'state'
      ? 2.2
      : clamp(7.5 - eco.annualGrowthPct * 0.45 + (100 - eco.energySupply) * 0.06, 1.5, 28);
  eco.unemploymentPct = Number((eco.unemploymentPct * 0.8 + targetUnemp * 0.2).toFixed(1));

  // Military power slowly tracks budget + readiness
  c.military.readiness = clamp(c.military.readiness + (eco.budgets.militaryPct - 6) * 0.25, 15, 100);
}

declare module './types' {
  interface EconomyState {
    axesOverrideGoods?: number;
  }
}

function runMonthlyTick(state: GameState): void {
  const player = state.countries[state.playerId];
  const tradePacts = Object.values(state.relations).filter((r) => r.tradePact).length;
  const recognizedCount = Object.values(state.relations).filter((r) => r.recognizedPlayer).length;
  const sanctionsPenalty = Object.values(state.relations).filter((r) => r.sanctionsFromTarget).length * -0.6;
  const recognitionBonus = state.playerId === 'lithuania_1990' ? Math.min(3.5, recognizedCount * 0.35) : 0;
  const tradeBonus = Math.min(3.5, tradePacts * 0.45) + recognitionBonus + sanctionsPenalty;
  const withheldPct = computeWithheldRepublicRevenuePct(state);

  updateMacroEconomyMonthly(player, tradeBonus, withheldPct);

  // Military budget directly drives Army Loyalty
  const milThreshold = state.playerId === 'ussr_1990' ? 10 : 3;
  if (player.economy.budgets.militaryPct < milThreshold) {
    player.politics.armyLoyalty = clamp(player.politics.armyLoyalty - 1.4, 0, 100);
  } else if (player.economy.budgets.militaryPct >= milThreshold + 4) {
    player.politics.armyLoyalty = clamp(player.politics.armyLoyalty + 0.8, 0, 100);
  }

  // USSR Subsidies budget directly affects non-independent republic unrest
  if (state.playerId === 'ussr_1990') {
    const subDelta = player.economy.budgets.subsidiesPct >= 18 ? -1.2 : player.economy.budgets.subsidiesPct < 10 ? 1.5 : 0;
    if (subDelta !== 0) {
      for (const rep of Object.values(state.republics)) {
        if (rep.status !== 'independent') {
          rep.unrest = clamp(rep.unrest + subDelta, 0, 100);
        }
      }
    }
  }

  // Political stability, unrest & faction popularity drift
  const livingPressure =
    Math.max(0, player.economy.inflationPct - 15) * 0.12 +
    Math.max(0, player.economy.unemploymentPct - 8) * 0.25 +
    Math.max(0, 60 - player.economy.goodsSupply) * 0.18;
  const welfareBuffer = (player.economy.budgets.servicesPct - 16) * 0.15;

  player.politics.unrest = clamp(
    player.politics.unrest + (livingPressure - welfareBuffer - (player.politics.legitimacy - 50) * 0.05) * 0.25,
    0,
    100
  );
  player.politics.stability = clamp(
    player.politics.stability + ((100 - player.politics.unrest) * 0.05 - 2.5 + (player.politics.legitimacy - 50) * 0.04),
    0,
    100
  );

  // Faction popularity aligns with how close player policy is to each faction's stances
  for (const f of player.politics.factions) {
    let alignment = 0;
    if (f.stances.ownership === player.politics.axes.ownership) alignment += 1.2;
    if (f.stances.centralization === player.politics.axes.centralization) alignment += 1.0;
    if (Math.abs(f.stances.libertiesTarget - player.politics.axes.civilLiberties) < 18) alignment += 1.0;
    const govPenalty = f.inGovernment && player.economy.inflationPct > 25 ? -1.4 : 0.2;
    f.popularity = clamp(Number((f.popularity + (alignment - 1.5 + govPenalty) * 0.4).toFixed(1)), 2, 95);
  }

  // Scheduled multiparty election check
  if (
    player.politics.axes.electoralSystem !== 'one_party' &&
    state.dayCount >= player.politics.nextElectionDay
  ) {
    const totalPop = player.politics.factions.reduce((acc, f) => acc + f.popularity, 0);
    for (const f of player.politics.factions) {
      f.seatShare = Math.max(1, Math.round((f.popularity / totalPop) * 100));
    }
    player.politics.nextElectionDay = state.dayCount + 365 * 4;
    const winner = [...player.politics.factions].sort((a, b) => b.seatShare - a.seatShare)[0];
    pushNotification(state, {
      id: `election_${state.dayCount}`,
      title: `General Election Held (${state.date.year})`,
      body: `${winner?.name ?? 'Leading coalition'} won the largest share with ${winner?.seatShare ?? 0}% of seats.`,
      category: 'political',
      severity: 'info',
      affectedIds: [state.playerId],
      requiresDecision: false,
      resolved: true,
    });
  }

  // Tier-1 & Tier-2 lightweight monthly macro updates
  for (const c of Object.values(state.countries)) {
    if (c.id === state.playerId) continue;
    if (c.tier === 'tier1') {
      updateMacroEconomyMonthly(c, 0.3);
    } else {
      c.economy.gdpBn = Number((c.economy.gdpBn * (1 + c.economy.annualGrowthPct / 1200)).toFixed(2));
    }
  }

  // Record monthly trend snapshot
  if (!Array.isArray(state.historySnapshots)) {
    state.historySnapshots = [];
  }
  state.historySnapshots.push({
    dayCount: state.dayCount,
    date: { ...state.date },
    gdpBn: player.economy.gdpBn,
    inflationPct: player.economy.inflationPct,
    stability: player.politics.stability,
    legitimacy: player.politics.legitimacy,
    recognizedCount: Object.values(state.relations).filter((r) => r.recognizedPlayer).length,
    energySupply: player.economy.energySupply,
    goodsSupply: player.economy.goodsSupply,
  });
  if (state.historySnapshots.length > 240) {
    state.historySnapshots.shift();
  }

  // Dynamic Regime Crisis (Coup / Revolution) when stability collapses or unrest boils over
  const hasOpenCoup = state.notifications.some((n) => n.id.startsWith('choice_dynamic_coup_') && !n.resolved);
  const lastCoupDay = state.notifications
    .filter((n) => n.id.startsWith('choice_dynamic_coup_'))
    .reduce((max, n) => Math.max(max, n.dayCount), -1000);

  if (
    !hasOpenCoup &&
    state.dayCount - lastCoupDay >= 365 &&
    (player.politics.stability < 18 || player.politics.unrest > 88)
  ) {
    const lowLoyalty = player.politics.armyLoyalty < 45;
    pushNotification(state, {
      id: `choice_dynamic_coup_${state.dayCount}`,
      title: lowLoyalty ? 'Mass Revolution Threatens the Government!' : 'Regime Crisis: Coup Rumors in the Capital',
      body: `With Stability at ${Math.round(player.politics.stability)} and Unrest at ${Math.round(player.politics.unrest)}%, crowds and rival factions are challenging state authority.`,
      category: 'crisis',
      severity: 'critical',
      affectedIds: [state.playerId],
      requiresDecision: true,
      resolved: false,
      choices: [
        {
          id: 'democratic_reset',
          label: 'Concede Emergency Reforms & Snap Transition',
          description: 'Expand civil liberties, call fresh elections, and defuse street pressure.',
          effectsSummary: '+18 Stability, -22 Unrest, +12 Liberties, Multiparty Rules',
        },
        {
          id: 'emergency_rule',
          label: 'Declare Martial Emergency & Purge Opposition',
          description: 'Attempt to hold power by decree using loyal security units.',
          effectsSummary: lowLoyalty
            ? 'HIGH RISK: Low Army Loyalty may backfire (-15 Legitimacy)'
            : '+14 Stability, -18 Unrest, -25 Civil Liberties, -20 Western Stance',
        },
      ],
    });
  }
}

function checkDynamicHistoricalEvents(state: GameState): void {
  const iso = toIsoDate(state.date);
  const triggerOnce = (id: string): boolean => {
    if (state.triggeredEventIds.includes(id)) return false;
    state.triggeredEventIds.push(id);
    return true;
  };

  // 0. Spring 1990 Baltic Wave (Estonia & Latvia)
  if (iso >= '1990-03-30' && triggerOnce('evt_1990_03_baltic_wave')) {
    const est = state.republics['estonia_1991'];
    const lat = state.republics['latvia_1991'];
    if (est && est.status !== 'independent') {
      est.status = 'sovereignty_declared';
      est.proIndependence = clamp(est.proIndependence + 8, 0, 100);
    }
    if (lat && lat.status !== 'independent') {
      lat.status = 'sovereignty_declared';
      lat.proIndependence = clamp(lat.proIndependence + 8, 0, 100);
    }
    pushNotification(state, {
      id: 'evt_baltic_wave_1990',
      title: 'Estonia & Latvia Push Sovereignty Declarations',
      body: 'Following Vilnius, parliaments in Tallinn and Riga initiate transition periods toward restoring full independence.',
      category: 'political',
      severity: 'info',
      affectedIds: ['estonia_1991', 'latvia_1991', 'lithuania_1990', 'ussr_1990'],
      requiresDecision: false,
      resolved: true,
    });
  }

  // 1. April 1990 Soviet Energy Blockade on Lithuania
  if (iso >= '1990-04-18' && triggerOnce('evt_1990_04_blockade')) {
    const ltRep = state.republics['lithuania_1990'];
    if (ltRep && ltRep.status !== 'independent') {
      if (state.playerId === 'lithuania_1990') {
        ltRep.blockadedByMoscow = true;
        if (state.relations['ussr_1990']) {
          state.relations['ussr_1990'].blockadeFromTarget = true;
          state.relations['ussr_1990'].energyDeal = false;
        }
        pushNotification(state, {
          id: 'choice_1990_blockade_lt',
          title: 'Moscow Cuts Oil & Gas Supplies to Lithuania',
          body: 'The Kremlin has imposed an economic and energy blockade to force Vilnius to suspend its 11 March declaration. Fuel reserves are dropping.',
          category: 'crisis',
          severity: 'critical',
          affectedIds: ['lithuania_1990', 'ussr_1990'],
          requiresDecision: true,
          resolved: false,
          choices: [
            {
              id: 'stand_firm',
              label: 'Hold the Declaration & Ration Energy',
              description: 'Refuse concessions, ration fuel, and appeal urgently to Nordic and Western capitals.',
              effectsSummary: '+6 Legitimacy, +8 Western Stance, -12 Energy Supply',
            },
            {
              id: 'moratorium',
              label: 'Offer Temporary 100-Day Moratorium',
              description: 'Pause implementation during talks to restore fuel shipments without revoking independence.',
              effectsSummary: '+15 Energy Supply, -5 Legitimacy, +15 USSR Stance',
            },
          ],
        });
      } else {
        pushNotification(state, {
          id: 'choice_1990_blockade_ussr',
          title: 'Lithuanian Stand-Off: Energy Blockade?',
          body: 'Vilnius refuses to retract its independence declaration. Hardliners demand cutting off Druzhba oil and gas to force compliance.',
          category: 'crisis',
          severity: 'critical',
          affectedIds: ['ussr_1990', 'lithuania_1990'],
          requiresDecision: true,
          resolved: false,
          choices: [
            {
              id: 'impose_blockade',
              label: 'Impose Economic & Energy Blockade',
              description: 'Cut oil and gas deliveries to Lithuania until the declaration is suspended.',
              effectsSummary: 'Blockades Lithuania, -10 Western Stance, +8 Baltic Unrest',
            },
            {
              id: 'open_talks',
              label: 'Open Constitutional Talks Instead',
              description: 'Avoid blockade and offer a negotiated secession/confederation framework.',
              effectsSummary: '+8 Western Stance, -5 Hardliner Popularity, -6 Baltic Unrest',
            },
          ],
        });
      }
    }
  }

  // 1b. August 1990 Gulf Crisis Oil Shock
  if (iso >= '1990-08-02' && triggerOnce('evt_1990_08_gulf_shock')) {
    const ussr = state.countries['ussr_1990'];
    const lt = state.countries['lithuania_1990'];
    if (ussr) {
      ussr.economy.treasuryBn = Number((ussr.economy.treasuryBn + 6.5).toFixed(2));
    }
    if (lt) {
      lt.economy.energySupply = clamp(lt.economy.energySupply - 6, 15, 100);
      lt.economy.inflationPct = clamp(lt.economy.inflationPct + 2.5, 0, 500);
    }
    pushNotification(state, {
      id: 'evt_gulf_oil_shock',
      title: 'Gulf Crisis Spikes Global Oil Prices',
      body: 'Iraq’s invasion of Kuwait sends crude oil surging. Energy exporters gain hard currency while import-dependent economies face higher fuel bills.',
      category: 'economic',
      severity: 'warning',
      affectedIds: ['ussr_1990', 'lithuania_1990'],
      requiresDecision: false,
      resolved: true,
    });
  }

  // 2. German Reunification (Oct 1990)
  if (iso >= '1990-10-03' && triggerOnce('evt_1990_10_germany')) {
    const east = state.countries['east_germany_1990'];
    const west = state.countries['west_germany_1990'];
    if (east && west) {
      west.name = 'Germany';
      west.economy.gdpBn = Number((west.economy.gdpBn + east.economy.gdpBn).toFixed(1));
      west.economy.populationM = Number((west.economy.populationM + east.economy.populationM).toFixed(1));
      state.blocMembers.warsaw_pact = state.blocMembers.warsaw_pact.filter((id) => id !== 'east_germany_1990');
      state.blocMembers.comecon = state.blocMembers.comecon.filter((id) => id !== 'east_germany_1990');
      delete state.countries['east_germany_1990'];
      delete state.relations['east_germany_1990'];
      pushNotification(state, {
        id: 'evt_germany_unified',
        title: 'German Reunification Completed',
        body: 'East and West Germany have unified under the 2+4 settlement, reshaping Central Europe and shrinking the Warsaw Pact.',
        category: 'diplomatic',
        severity: 'warning',
        affectedIds: ['west_germany_1990'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // 3. January 1991 Baltic Flashpoint
  if (iso >= '1991-01-13' && triggerOnce('evt_1991_01_vilnius')) {
    const ltRep = state.republics['lithuania_1990'];
    if (ltRep && ltRep.status !== 'independent') {
      pushNotification(state, {
        id: 'choice_1991_01_vilnius',
        title: 'January Crisis in Vilnius',
        body: 'Crowds surround the Vilnius TV Tower and Supreme Council as Soviet paratroopers deploy around key buildings.',
        category: 'crisis',
        severity: 'critical',
        affectedIds: ['lithuania_1990', 'ussr_1990'],
        requiresDecision: true,
        resolved: false,
        choices:
          state.playerId === 'lithuania_1990'
            ? [
                {
                  id: 'civil_defense',
                  label: 'Mobilize Peaceful Civil Barricades',
                  description: 'Rally citizens peacefully around parliament and broadcast globally.',
                  effectsSummary: '+12 Legitimacy, +15 Western Stance, -6 Stability',
                },
                {
                  id: 'arm_militia',
                  label: 'Authorize Armed Defense Volunteers',
                  description: 'Risk bloody escalation to deter seizure of government buildings.',
                  effectsSummary: '+10 Military Readiness, -12 Stability, War Risk',
                },
              ]
            : [
                {
                  id: 'pull_back',
                  label: 'Order Troops Back to Barracks',
                  description: 'De-escalate immediately to protect Western diplomacy and avoid bloodshed.',
                  effectsSummary: '+10 Western Stance, -6 Hardliner Popularity, +6 Lithuania Separatism',
                },
                {
                  id: 'seize_tower',
                  label: 'Storm Key Media & Government Sites',
                  description: 'Use force to reassert Moscow authority over Vilnius.',
                  effectsSummary: '-25 Western Stance, +15 Republic Unrest, -10 Legitimacy',
                },
              ],
      });
    }
  }

  // 3b. March 1991 All-Union Referendum (USSR)
  if (iso >= '1991-03-17' && triggerOnce('evt_1991_03_union_referendum')) {
    if (state.playerId === 'ussr_1990') {
      pushNotification(state, {
        id: 'choice_1991_referendum_ussr',
        title: 'All-Union Referendum on the Future of the USSR',
        body: 'Voters across nine republics back a renewed federation, while six republics boycott. How will Moscow structure the Union?',
        category: 'political',
        severity: 'warning',
        affectedIds: ['ussr_1990'],
        requiresDecision: true,
        resolved: false,
        choices: [
          {
            id: 'new_union_treaty',
            label: 'Draft Confederal New Union Treaty',
            description: 'Grant republics broad economic and political sovereignty inside a renewed Union.',
            effectsSummary: 'Confederal axis, -10 Republic Unrest, +10 Legitimacy',
          },
          {
            id: 'preserve_center',
            label: 'Reassert Central Union Authority',
            description: 'Insist on unified fiscal and security control from Moscow.',
            effectsSummary: '+6 Army Loyalty, +10 Republic Separatism, -6 Legitimacy',
          },
        ],
      });
    }
  }

  // 4. July 1991 Comecon & Warsaw Pact Dissolution
  if (iso >= '1991-07-01' && triggerOnce('evt_1991_07_warsaw_end')) {
    const wp = state.blocMembers.warsaw_pact;
    if (wp.length > 1) {
      state.blocMembers.warsaw_pact = [];
      state.blocMembers.comecon = [];
      for (const c of Object.values(state.countries)) {
        c.blocs = c.blocs.filter((b) => b !== 'warsaw_pact' && b !== 'comecon');
      }
      pushNotification(state, {
        id: 'evt_warsaw_dissolved',
        title: 'Warsaw Pact & Comecon Dissolved',
        body: 'Eastern European states formally dissolve the Warsaw Pact and Comecon, ending Cold War bloc structures in Central Europe.',
        category: 'diplomatic',
        severity: 'warning',
        affectedIds: ['ussr_1990', 'poland_1990', 'czechoslovakia_1990', 'hungary_1990'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // 5. August 1991 Coup Risk in Moscow
  if (iso >= '1991-08-19' && triggerOnce('evt_1991_08_coup')) {
    const ussr = state.countries['ussr_1990'];
    if (ussr && ussr.politics.stability < 65) {
      if (state.playerId === 'ussr_1990') {
        pushNotification(state, {
          id: 'choice_1991_coup_ussr',
          title: 'State Emergency Committee Attempts Coup in Moscow!',
          body: 'Hardline ministers and security chiefs have declared a State of Emergency ahead of the New Union Treaty signing. Tanks are rolling into Moscow.',
          category: 'crisis',
          severity: 'critical',
          affectedIds: ['ussr_1990'],
          requiresDecision: true,
          resolved: false,
          choices: [
            {
              id: 'defeat_coup',
              label: 'Back Democratic Resistance & Arrest Plotters',
              description: 'Reject the coup, restore constitutional order, and weaken CPSU hardliners.',
              effectsSummary: '+12 Civil Liberties, +10 Western Stance, +14 Republic Separatism',
            },
            {
              id: 'join_gkchp',
              label: 'Impose Hardline Emergency Rule',
              description: 'Suspend opposition parties and deploy the army across restive republics.',
              effectsSummary: 'Authoritarian Emergency Constitution, -30 Western Stance, +20 Unrest',
            },
          ],
        });
      } else {
        // AI USSR faces coup shock
        ussr.politics.stability = clamp(ussr.politics.stability - 16, 0, 100);
        for (const rep of Object.values(state.republics)) {
          rep.proIndependence = clamp(rep.proIndependence + 18, 0, 100);
        }
        pushNotification(state, {
          id: 'evt_1991_coup_lt',
          title: 'Coup Attempt Shakes Moscow',
          body: 'Hardliners attempted to seize power in the Kremlin and collapsed within days, accelerating republics’ push for full independence.',
          category: 'crisis',
          severity: 'critical',
          affectedIds: ['ussr_1990', 'lithuania_1990'],
          requiresDecision: false,
          resolved: true,
        });
      }
    }
  }

  // 6. Dynamic USSR Breakup / Recognition Cascade (Dec 1991+ if stability low or republics rebel)
  if (iso >= '1991-12-08' && !state.triggeredEventIds.includes('evt_ussr_dissolved')) {
    const ussr = state.countries['ussr_1990'];
    const confederated = Object.values(state.republics).filter((r) => r.status === 'confederated').length;
    const shouldDissolve =
      ussr &&
      confederated < 6 &&
      (ussr.politics.stability < 36 || (state.playerId === 'lithuania_1990' && ussr.politics.stability < 48));

    if (shouldDissolve && triggerOnce('evt_ussr_dissolved')) {
      for (const rep of Object.values(state.republics)) {
        rep.status = 'independent';
        rep.blockadedByMoscow = false;
        activateSuccessorCountry(state, rep);
      }
      if (state.playerId === 'lithuania_1990') {
        const oldUssrRel = state.relations['ussr_1990'];
        if (state.relations['russia_1991'] && oldUssrRel) {
          state.relations['russia_1991'].stance = clamp(oldUssrRel.stance + 35, -100, 100);
          state.relations['russia_1991'].recognizedPlayer = true;
        }
        delete state.relations['ussr_1990'];
        delete state.countries['ussr_1990'];
        grantGlobalIndependenceRecognition(state);
      } else if (ussr) {
        ussr.name = 'Russia';
        ussr.economy.gdpBn = Number((ussr.economy.gdpBn * 0.58).toFixed(1));
        ussr.economy.populationM = 148.3;
      }
      pushNotification(state, {
        id: 'evt_ussr_dissolved_notif',
        title: 'Dissolution of the Soviet Union',
        body:
          state.playerId === 'lithuania_1990'
            ? 'The USSR has dissolved! All 15 republics are now independent states, Lithuania has achieved full international recognition, and EU/NATO integration is open.'
            : 'The union republics have signed dissolution accords. All 15 republics emerge as independent states, with Russia assuming the continuing seat.',
        category: 'political',
        severity: 'critical',
        affectedIds: ['russia_1991', 'ukraine_1991', 'lithuania_1990'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // 6b. 1992 Yugoslavia Breakup & 1993 Czechoslovakia Split
  if (iso >= '1992-04-27' && triggerOnce('evt_1992_yugoslavia_breakup')) {
    const yugo = state.countries['yugoslavia_1990'];
    if (yugo) {
      const isLtIndep = state.republics['lithuania_1990']?.status === 'independent';
      const specs = [
        { id: 'slovenia_1991', name: 'Slovenia', gdp: 12.6, pop: 2.0, lib: 82, power: 22 },
        { id: 'croatia_1991', name: 'Croatia', gdp: 18.0, pop: 4.8, lib: 66, power: 36 },
        { id: 'bosnia_1992', name: 'Bosnia and Herzegovina', gdp: 6.5, pop: 4.4, lib: 52, power: 28 },
        { id: 'macedonia_1991', name: 'North Macedonia', gdp: 4.2, pop: 2.0, lib: 68, power: 18 },
        { id: 'fr_yugoslavia_1992', name: 'FR Yugoslavia', gdp: 28.0, pop: 10.6, lib: 38, power: 48 },
      ];
      for (const s of specs) {
        state.countries[s.id] = makeDefaultTier1Country(s.id, s.name, {
          gdpBn: s.gdp,
          popM: s.pop,
          growth: -8.0,
          inflation: 45,
          unemp: 16,
          debtBn: s.gdp * 0.3,
          power: s.power,
          liberties: s.lib,
          ownership: 'mixed',
          blocs: [],
          infraScore: 52,
        });
        state.relations[s.id] = makeRelation(s.id, 15, {
          recognizedPlayer: state.playerId === 'ussr_1990' || isLtIndep,
        });
      }
      delete state.countries['yugoslavia_1990'];
      delete state.relations['yugoslavia_1990'];
      pushNotification(state, {
        id: 'evt_yugoslavia_breakup_notif',
        title: 'Breakup of Yugoslavia',
        body: 'Slovenia, Croatia, Bosnia and Herzegovina, and North Macedonia emerge as independent states alongside the Federal Republic of Yugoslavia.',
        category: 'political',
        severity: 'warning',
        affectedIds: ['slovenia_1991', 'croatia_1991', 'bosnia_1992', 'fr_yugoslavia_1992'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  if (iso >= '1993-01-01' && triggerOnce('evt_1993_czechoslovakia_split')) {
    const cz = state.countries['czechoslovakia_1990'];
    if (cz) {
      const isLtIndep = state.republics['lithuania_1990']?.status === 'independent';
      const specs = [
        { id: 'czech_republic_1993', name: 'Czech Republic', gdp: 35.0, pop: 10.3, lib: 86, power: 32 },
        { id: 'slovakia_1993', name: 'Slovakia', gdp: 14.5, pop: 5.3, lib: 76, power: 24 },
      ];
      for (const s of specs) {
        state.countries[s.id] = makeDefaultTier1Country(s.id, s.name, {
          gdpBn: s.gdp,
          popM: s.pop,
          growth: 1.5,
          inflation: 12,
          unemp: 4.5,
          debtBn: s.gdp * 0.2,
          power: s.power,
          liberties: s.lib,
          ownership: 'mixed',
          blocs: [],
          infraScore: 62,
        });
        state.relations[s.id] = makeRelation(s.id, 28, {
          recognizedPlayer: state.playerId === 'ussr_1990' || isLtIndep,
        });
      }
      delete state.countries['czechoslovakia_1990'];
      delete state.relations['czechoslovakia_1990'];
      pushNotification(state, {
        id: 'evt_czechoslovakia_split_notif',
        title: 'Velvet Divorce: Czech Republic & Slovakia',
        body: 'Czechoslovakia peacefully dissolves into the Czech Republic and Slovakia.',
        category: 'political',
        severity: 'info',
        affectedIds: ['czech_republic_1993', 'slovakia_1993'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // 6c. 1999 & 2004 NATO/EU Accession Windows
  if (iso >= '1999-03-12' && triggerOnce('evt_1999_nato_window')) {
    const lt = state.countries['lithuania_1990'];
    const ltRep = state.republics['lithuania_1990'];
    const eligibleLt =
      state.playerId === 'lithuania_1990' &&
      lt &&
      !lt.blocs.includes('nato') &&
      lt.politics.axes.civilLiberties >= 68 &&
      lt.politics.axes.electoralSystem === 'multiparty' &&
      ltRep?.status === 'independent';

    if (eligibleLt) {
      pushNotification(state, {
        id: 'choice_1999_nato_invite',
        title: 'NATO Enlargement Invitation',
        body: 'Brussels opens membership talks with Central and Eastern European democracies. Lithuania meets NATO political criteria.',
        category: 'diplomatic',
        severity: 'warning',
        affectedIds: ['lithuania_1990', 'united_states_1990'],
        requiresDecision: true,
        resolved: false,
        choices: [
          {
            id: 'join_nato',
            label: 'Accept NATO Accession Path',
            description: 'Integrate Lithuanian defense with NATO collective security.',
            effectsSummary: 'Joins NATO, +12 Legitimacy, -15 Moscow Stance',
          },
          {
            id: 'stay_nonaligned',
            label: 'Remain Militarily Non-Aligned',
            description: 'Preserve neutrality to avoid antagonizing Moscow.',
            effectsSummary: '+10 Moscow Stance, remains outside NATO',
          },
        ],
      });
    } else {
      pushNotification(state, {
        id: 'evt_1999_nato_enlargement',
        title: 'NATO Enlargement Wave Opens',
        body: 'Central and Eastern European democracies are entering NATO. Eligible democratic states can apply via the Blocs tab.',
        category: 'diplomatic',
        severity: 'info',
        affectedIds: ['poland_1990', 'hungary_1990', 'czechoslovakia_1990', 'lithuania_1990'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  if (iso >= '2004-05-01' && triggerOnce('evt_2004_eu_window')) {
    const lt = state.countries['lithuania_1990'];
    const ltRep = state.republics['lithuania_1990'];
    const eligibleLt =
      state.playerId === 'lithuania_1990' &&
      lt &&
      !lt.blocs.includes('eu') &&
      lt.politics.axes.civilLiberties >= 68 &&
      lt.politics.axes.electoralSystem === 'multiparty' &&
      ltRep?.status === 'independent';

    if (eligibleLt) {
      pushNotification(state, {
        id: 'choice_2004_eu_invite',
        title: 'European Union Enlargement Treaty',
        body: 'The European Union invites eligible post-Soviet democracies to join the single market in its historic 2004 expansion.',
        category: 'diplomatic',
        severity: 'warning',
        affectedIds: ['lithuania_1990', 'west_germany_1990', 'france_1990'],
        requiresDecision: true,
        resolved: false,
        choices: [
          {
            id: 'join_eu',
            label: 'Sign EU Accession Treaty',
            description: 'Join the European Union single market and institutions.',
            effectsSummary: 'Joins EU, +10 Goods Supply, +8 Legitimacy',
          },
          {
            id: 'decline_eu',
            label: 'Decline EU Membership',
            description: 'Retain full independent trade and regulatory policy.',
            effectsSummary: 'Remains outside EU',
          },
        ],
      });
    } else {
      pushNotification(state, {
        id: 'evt_2004_eu_enlargement',
        title: 'Historic European Union Enlargement',
        body: 'The European Union expands eastward. Check the Blocs tab to verify EU & NATO accession eligibility.',
        category: 'diplomatic',
        severity: 'info',
        affectedIds: ['lithuania_1990', 'poland_1990', 'estonia_1991', 'latvia_1991'],
        requiresDecision: false,
        resolved: true,
      });
    }
  }

  // 7. 2005 Core Arc Completion
  if (!state.endlessMode && !state.arcCompleted && compareDates(state.date, CORE_ARC_END_DATE) >= 0) {
    state.arcCompleted = true;
    state.speed = 0;
    pushNotification(state, {
      id: 'evt_2005_arc_complete',
      title: '1990–2005 Core Campaign Complete',
      body: 'You have reached 31 December 2005. Review your country’s transformation, or enable Endless Sandbox mode to continue simulating past 2005.',
      category: 'political',
      severity: 'info',
      affectedIds: [state.playerId],
      requiresDecision: false,
      resolved: true,
    });
  }
}

export function resolveEventChoice(
  state: GameState,
  notificationId: string,
  choiceId: string
): GameState {
  const next = structuredClone(state);
  const notif = next.notifications.find((n) => n.id === notificationId);
  if (!notif || notif.resolved) return state;

  const player = next.countries[next.playerId];
  notif.resolved = true;
  notif.chosenOptionId = choiceId;

  if (notificationId === 'choice_1990_blockade_lt') {
    if (choiceId === 'stand_firm') {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 6, 0, 100);
      player.economy.energySupply = clamp(player.economy.energySupply - 12, 15, 100);
      for (const rel of Object.values(next.relations)) {
        if (rel.targetId !== 'ussr_1990') rel.stance = clamp(rel.stance + 8, -100, 100);
      }
    } else {
      player.politics.legitimacy = clamp(player.politics.legitimacy - 5, 0, 100);
      player.economy.energySupply = clamp(player.economy.energySupply + 15, 0, 100);
      if (next.republics['lithuania_1990']) next.republics['lithuania_1990'].blockadedByMoscow = false;
      if (next.relations['ussr_1990']) {
        next.relations['ussr_1990'].blockadeFromTarget = false;
        next.relations['ussr_1990'].stance = clamp(next.relations['ussr_1990'].stance + 15, -100, 100);
      }
    }
  } else if (notificationId === 'choice_1990_blockade_ussr') {
    if (choiceId === 'impose_blockade') {
      if (next.republics['lithuania_1990']) {
        next.republics['lithuania_1990'].blockadedByMoscow = true;
        next.republics['lithuania_1990'].unrest += 8;
      }
      for (const rel of Object.values(next.relations)) {
        const t = next.countries[rel.targetId];
        if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance - 10, -100, 100);
      }
    } else {
      for (const rel of Object.values(next.relations)) {
        const t = next.countries[rel.targetId];
        if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance + 8, -100, 100);
      }
      if (next.republics['lithuania_1990']) next.republics['lithuania_1990'].unrest = clamp(next.republics['lithuania_1990'].unrest - 6, 0, 100);
    }
  } else if (notificationId === 'choice_1991_01_vilnius') {
    if (next.playerId === 'lithuania_1990') {
      if (choiceId === 'civil_defense') {
        player.politics.legitimacy = clamp(player.politics.legitimacy + 12, 0, 100);
        player.politics.stability = clamp(player.politics.stability - 6, 0, 100);
        for (const rel of Object.values(next.relations)) {
          if (rel.targetId !== 'ussr_1990') rel.stance = clamp(rel.stance + 15, -100, 100);
        }
      } else {
        player.military.readiness = clamp(player.military.readiness + 10, 0, 100);
        player.politics.stability = clamp(player.politics.stability - 12, 0, 100);
        if (next.relations['ussr_1990']) next.relations['ussr_1990'].stance = -95;
      }
    } else {
      if (choiceId === 'pull_back') {
        for (const rel of Object.values(next.relations)) {
          const t = next.countries[rel.targetId];
          if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance + 10, -100, 100);
        }
      } else {
        player.politics.legitimacy = clamp(player.politics.legitimacy - 10, 0, 100);
        for (const rel of Object.values(next.relations)) {
          const t = next.countries[rel.targetId];
          if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance - 25, -100, 100);
        }
        for (const rep of Object.values(next.republics)) {
          rep.unrest = clamp(rep.unrest + 15, 0, 100);
        }
      }
    }
  } else if (notificationId === 'choice_1991_coup_ussr') {
    if (choiceId === 'defeat_coup') {
      player.politics.axes.civilLiberties = clamp(player.politics.axes.civilLiberties + 12, 0, 100);
      player.politics.stability = clamp(player.politics.stability - 8, 0, 100);
      for (const rep of Object.values(next.republics)) {
        if (rep.status !== 'confederated') rep.proIndependence = clamp(rep.proIndependence + 14, 0, 100);
      }
    } else {
      player.politics.constitution = 'authoritarian_emergency';
      player.politics.axes.electoralSystem = 'one_party';
      player.politics.axes.civilLiberties = 18;
      player.politics.unrest = clamp(player.politics.unrest + 20, 0, 100);
      for (const rel of Object.values(next.relations)) {
        const t = next.countries[rel.targetId];
        if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance - 30, -100, 100);
      }
    }
  } else if (notificationId === 'choice_1991_referendum_ussr') {
    if (choiceId === 'new_union_treaty') {
      player.politics.axes.centralization = 'confederal';
      player.politics.legitimacy = clamp(player.politics.legitimacy + 10, 0, 100);
      for (const rep of Object.values(next.republics)) {
        if (rep.status !== 'independent') rep.unrest = clamp(rep.unrest - 10, 0, 100);
      }
    } else {
      player.politics.armyLoyalty = clamp(player.politics.armyLoyalty + 6, 0, 100);
      player.politics.legitimacy = clamp(player.politics.legitimacy - 6, 0, 100);
      for (const rep of Object.values(next.republics)) {
        if (rep.status !== 'independent') rep.proIndependence = clamp(rep.proIndependence + 10, 0, 100);
      }
    }
  } else if (notificationId.startsWith('choice_dynamic_coup_')) {
    if (choiceId === 'democratic_reset') {
      player.politics.stability = clamp(player.politics.stability + 18, 0, 100);
      player.politics.unrest = clamp(player.politics.unrest - 22, 0, 100);
      player.politics.axes.civilLiberties = clamp(player.politics.axes.civilLiberties + 12, 0, 100);
      player.politics.axes.electoralSystem = 'multiparty';
      player.politics.legitimacy = clamp(player.politics.legitimacy + 10, 0, 100);
    } else {
      if (player.politics.armyLoyalty < 45) {
        player.politics.legitimacy = clamp(player.politics.legitimacy - 15, 0, 100);
        player.politics.stability = clamp(player.politics.stability - 5, 0, 100);
      } else {
        player.politics.stability = clamp(player.politics.stability + 14, 0, 100);
        player.politics.unrest = clamp(player.politics.unrest - 18, 0, 100);
        player.politics.axes.civilLiberties = clamp(player.politics.axes.civilLiberties - 25, 0, 100);
        for (const rel of Object.values(next.relations)) {
          const t = next.countries[rel.targetId];
          if (t && t.politics.axes.civilLiberties >= 70) rel.stance = clamp(rel.stance - 20, -100, 100);
        }
      }
    }
  } else if (notificationId === 'choice_1999_nato_invite') {
    if (choiceId === 'join_nato') {
      if (!player.blocs.includes('nato')) player.blocs.push('nato');
      if (!next.blocMembers.nato.includes(next.playerId)) next.blocMembers.nato.push(next.playerId);
      player.politics.legitimacy = clamp(player.politics.legitimacy + 12, 0, 100);
      if (next.relations['ussr_1990']) {
        next.relations['ussr_1990'].stance = clamp(next.relations['ussr_1990'].stance - 15, -100, 100);
      }
    } else if (next.relations['ussr_1990']) {
      next.relations['ussr_1990'].stance = clamp(next.relations['ussr_1990'].stance + 10, -100, 100);
    }
  } else if (notificationId === 'choice_2004_eu_invite') {
    if (choiceId === 'join_eu') {
      if (!player.blocs.includes('eu')) player.blocs.push('eu');
      if (!next.blocMembers.eu.includes(next.playerId)) next.blocMembers.eu.push(next.playerId);
      player.economy.goodsSupply = clamp(player.economy.goodsSupply + 10, 0, 100);
      player.politics.legitimacy = clamp(player.politics.legitimacy + 8, 0, 100);
    }
  }

  next.historyLog.unshift({
    dayCount: next.dayCount,
    date: { ...next.date },
    category: 'crisis' as NotificationCategory,
    summary: `Decision: ${notif.title} -> ${choiceId}`,
  });
  return next;
}

function stepDayInPlace(next: GameState): void {
  next.date = addDays(next.date, 1);
  next.dayCount += 1;

  checkDynamicHistoricalEvents(next);

  if (next.dayCount % 7 === 0) {
    runWeeklyTick(next);
  }
  if (next.date.day === 1) {
    runMonthlyTick(next);
  }
}

export function advanceDay(state: GameState): GameState {
  if (!state.endlessMode && state.arcCompleted) {
    return state;
  }
  const next = structuredClone(state);
  stepDayInPlace(next);
  return next;
}

export function advanceDays(state: GameState, days: number): GameState {
  if (!state.endlessMode && state.arcCompleted) {
    return state;
  }
  const current = structuredClone(state);
  for (let i = 0; i < days; i++) {
    stepDayInPlace(current);
    if (!current.endlessMode && current.arcCompleted) break;
    // Pause automatically if an unresolved critical decision popped up
    if (current.notifications.some((n) => n.requiresDecision && !n.resolved)) {
      current.speed = 0;
      break;
    }
  }
  return current;
}

export function computeSovereigntyProgress(state: GameState): SovereigntyProgress {
  const lt = state.countries['lithuania_1990'];
  const ltRep = state.republics['lithuania_1990'];
  const rels = Object.values(state.relations);
  const recogCount = rels.filter((r) => r.recognizedPlayer).length;
  const majorIds = new Set(['united_states_1990', 'west_germany_1990', 'united_kingdom_1990', 'france_1990']);
  const majorRecog = rels.filter((r) => r.recognizedPlayer && majorIds.has(r.targetId)).length;
  const hasAltEnergy = rels.some((r) => r.targetId !== 'ussr_1990' && r.energyDeal);
  const moscowSettled =
    ltRep?.status === 'independent' || Boolean(state.relations['ussr_1990']?.recognizedPlayer);
  const stableDemo =
    Boolean(lt) &&
    lt.politics.stability >= 55 &&
    lt.politics.axes.civilLiberties >= 68 &&
    !lt.economy.inDefault;

  const milestones = [
    {
      id: 'recog',
      label: 'International Recognition (8+ states, 2+ major powers)',
      done: recogCount >= 8 && majorRecog >= 2,
      detail: `${recogCount}/8 states (${majorRecog}/2 major)`,
    },
    {
      id: 'energy',
      label: 'Energy Corridor Outside Moscow',
      done: hasAltEnergy,
      detail: hasAltEnergy ? 'Secured' : 'Vulnerable to USSR blockade',
    },
    {
      id: 'moscow',
      label: 'Moscow Recognition or Union Dissolution',
      done: moscowSettled,
      detail: moscowSettled ? 'Sovereign' : 'Contested by Moscow',
    },
    {
      id: 'demo',
      label: 'Stable Democratic State (Stab >= 55, Lib >= 68)',
      done: stableDemo,
      detail: lt
        ? `Stab ${Math.round(lt.politics.stability)}, Lib ${Math.round(lt.politics.axes.civilLiberties)}`
        : 'N/A',
    },
  ];

  // Weighted 0..100 score so every single recognition/action visibly moves the bar
  const recogPts = Math.min(35, recogCount * 3 + majorRecog * 5);
  const energyPts = hasAltEnergy ? 20 : 0;
  const moscowPts = moscowSettled ? 25 : 0;
  const demoPts = stableDemo ? 20 : Math.min(15, Math.round((lt?.politics.stability ?? 0) * 0.15));
  const scorePct = Math.min(100, recogPts + energyPts + moscowPts + demoPts);

  return { scorePct, milestones };
}

export function getMonthlyPressures(state: GameState): ActivePressure[] {
  const player = state.countries[state.playerId];
  const pressures: ActivePressure[] = [];
  const breakdown = getEconomyBreakdown(state, state.playerId);

  if (breakdown.netBalanceBn < 0) {
    pressures.push({
      label: 'Fiscal Deficit',
      impact: `${breakdown.netBalanceBn.toFixed(2)}B/mo -> rising debt & inflation`,
      severity: 'bad',
    });
  } else {
    pressures.push({
      label: 'Fiscal Surplus',
      impact: `+${breakdown.netBalanceBn.toFixed(2)}B/mo -> growing treasury`,
      severity: 'good',
    });
  }

  if (breakdown.withheldRevenuePct > 0) {
    pressures.push({
      label: 'Rebellious Republics Withholding Taxes',
      impact: `-${breakdown.withheldRevenuePct}% Union revenue`,
      severity: 'bad',
    });
  }

  if (player.economy.goodsSupply < 55) {
    pressures.push({
      label: 'Consumer Goods Shortages',
      impact: 'Driving inflation & monthly unrest',
      severity: 'bad',
    });
  }

  if (player.economy.energySupply < 55) {
    pressures.push({
      label: 'Energy Supply Crunch',
      impact: 'Dragging GDP growth & stability',
      severity: 'bad',
    });
  }

  const govSeats = player.politics.factions
    .filter((f) => f.inGovernment)
    .reduce((a, f) => a + f.seatShare, 0);
  if (govSeats < 50) {
    pressures.push({
      label: 'Minority Governing Coalition',
      impact: `Only ${govSeats}% seats -> eroding stability`,
      severity: 'warn',
    });
  }

  const milThreshold = state.playerId === 'ussr_1990' ? 10 : 3;
  if (player.economy.budgets.militaryPct < milThreshold) {
    pressures.push({
      label: 'Military Underfunded',
      impact: '-1.4 Army Loyalty/mo (coup risk)',
      severity: 'warn',
    });
  }

  return pressures;
}

export function buildCampaignSummary(state: GameState): CampaignSummary {
  const player = state.countries[state.playerId];
  const snaps = state.historySnapshots ?? [];
  const startGdpBn = snaps[0]?.gdpBn ?? player.economy.gdpBn;
  const peakInflationPct = snaps.reduce((max, s) => Math.max(max, s.inflationPct), player.economy.inflationPct);
  const recognitionsCount = Object.values(state.relations).filter((r) => r.recognizedPlayer).length;
  const independentRepublicsCount = Object.values(state.republics).filter((r) => r.status === 'independent').length;

  return {
    playerName: player.name,
    startGdpBn,
    endGdpBn: player.economy.gdpBn,
    peakInflationPct,
    stability: player.politics.stability,
    legitimacy: player.politics.legitimacy,
    recognitionsCount,
    independentRepublicsCount,
    blocsJoined: [...player.blocs],
    highlights: state.historyLog.slice(0, 8),
  };
}
