import { activateSuccessorCountry } from './engine';
import type {
  ActionResult,
  BlocId,
  BudgetAllocation,
  CentralizationModel,
  ConstitutionType,
  ElectoralSystem,
  GameState,
  MilitaryPosture,
  NotificationCategory,
  OwnershipModel,
  PoliticalFaction,
  RecognitionPreview,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function cloneForAction(state: GameState): GameState {
  return structuredClone(state);
}

function recordHistory(
  state: GameState,
  category: NotificationCategory,
  summary: string
): void {
  state.historyLog.unshift({
    dayCount: state.dayCount,
    date: { ...state.date },
    category,
    summary,
  });
  if (state.historyLog.length > 250) {
    state.historyLog.length = 250;
  }
}

export function setPolicyAxis(
  state: GameState,
  axis: 'ownership' | 'civilLiberties' | 'centralization' | 'militaryPosture' | 'electoralSystem',
  value: OwnershipModel | number | CentralizationModel | MilitaryPosture | ElectoralSystem
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const cost = axis === 'civilLiberties' ? 5 : 10;
  if (player.politics.politicalCapital < cost) {
    return {
      state,
      result: {
        ok: false,
        message: `Requires ${cost} Political Capital (you have ${Math.round(player.politics.politicalCapital)}).`,
        changes: [],
      },
    };
  }

  const changes: string[] = [];
  player.politics.politicalCapital -= cost;

  if (axis === 'ownership') {
    const prev = player.politics.axes.ownership;
    const target = value as OwnershipModel;
    if (prev === target) {
      return { state, result: { ok: false, message: 'Ownership is already at that level.', changes: [] } };
    }
    player.politics.axes.ownership = target;
    player.politics.stability = clamp(player.politics.stability - 4, 0, 100);
    if (target === 'private') {
      player.economy.unemploymentPct = clamp(player.economy.unemploymentPct + 2.5, 0.5, 40);
      player.economy.goodsSupply = clamp(player.economy.goodsSupply + 6, 0, 100);
    } else if (target === 'state') {
      player.economy.unemploymentPct = clamp(player.economy.unemploymentPct - 1.5, 0.5, 40);
      player.economy.goodsSupply = clamp(player.economy.goodsSupply - 5, 0, 100);
    }
    changes.push(`Economic ownership shifted from ${prev} to ${target} (-${cost} Pol. Capital, -4 Stability).`);
  } else if (axis === 'civilLiberties') {
    const target = clamp(Number(value), 0, 100);
    const delta = target - player.politics.axes.civilLiberties;
    player.politics.axes.civilLiberties = target;
    if (delta > 0) {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 3, 0, 100);
      player.politics.unrest = clamp(player.politics.unrest - 2, 0, 100);
      changes.push(`Civil liberties expanded to ${target}/100 (+3 Legitimacy, -2 Unrest).`);
    } else {
      player.politics.legitimacy = clamp(player.politics.legitimacy - 4, 0, 100);
      player.politics.unrest = clamp(player.politics.unrest + 3, 0, 100);
      changes.push(`Civil liberties restricted to ${target}/100 (-4 Legitimacy, +3 Unrest).`);
    }
  } else if (axis === 'centralization') {
    const prev = player.politics.axes.centralization;
    const target = value as CentralizationModel;
    if (prev === target) {
      return { state, result: { ok: false, message: 'Centralization is already set to that model.', changes: [] } };
    }
    player.politics.axes.centralization = target;
    if (next.playerId === 'ussr_1990') {
      const deltaUnrest = target === 'confederal' || target === 'decentralized' ? -5 : 8;
      for (const rep of Object.values(next.republics)) {
        if (rep.status !== 'independent') {
          rep.unrest = clamp(rep.unrest + deltaUnrest, 0, 100);
        }
      }
      changes.push(`Union centralization changed from ${prev} to ${target} (${deltaUnrest >= 0 ? '+' : ''}${deltaUnrest} republic unrest).`);
    } else {
      changes.push(`State centralization changed from ${prev} to ${target}.`);
    }
  } else if (axis === 'militaryPosture') {
    const target = value as MilitaryPosture;
    player.politics.axes.militaryPosture = target;
    changes.push(`Military posture set to ${target}.`);
  } else if (axis === 'electoralSystem') {
    const target = value as ElectoralSystem;
    player.politics.axes.electoralSystem = target;
    if (target === 'multiparty' || target === 'direct_assembly') {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 6, 0, 100);
    } else {
      player.politics.legitimacy = clamp(player.politics.legitimacy - 6, 0, 100);
    }
    changes.push(`Electoral rules reformed to ${target}.`);
  }

  recordHistory(next, 'political', changes[0] ?? `Adjusted policy axis ${axis}.`);
  return { state: next, result: { ok: true, message: changes[0] ?? 'Policy updated.', changes } };
}

export function shiftFactionPlatform(
  state: GameState,
  factionId: string,
  updates: Partial<PoliticalFaction['stances']>
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const faction = player.politics.factions.find((f) => f.id === factionId);
  if (!faction) {
    return { state, result: { ok: false, message: 'Faction not found.', changes: [] } };
  }
  if (player.politics.politicalCapital < 8) {
    return { state, result: { ok: false, message: 'Requires 8 Political Capital.', changes: [] } };
  }

  player.politics.politicalCapital -= 8;
  let shiftSeverity = 0;
  if (updates.ownership && updates.ownership !== faction.stances.ownership) {
    shiftSeverity += updates.ownership === 'private' && faction.stances.ownership === 'state' ? 12 : 6;
    faction.stances.ownership = updates.ownership;
  }
  if (updates.centralization && updates.centralization !== faction.stances.centralization) {
    shiftSeverity += 6;
    faction.stances.centralization = updates.centralization;
  }
  if (updates.militaryPosture && updates.militaryPosture !== faction.stances.militaryPosture) {
    shiftSeverity += 4;
    faction.stances.militaryPosture = updates.militaryPosture;
  }
  if (typeof updates.libertiesTarget === 'number') {
    shiftSeverity += Math.round(Math.abs(updates.libertiesTarget - faction.stances.libertiesTarget) / 10);
    faction.stances.libertiesTarget = clamp(updates.libertiesTarget, 0, 100);
  }

  const popLoss = Math.min(14, Math.max(2, Math.round(shiftSeverity * 0.6)));
  faction.popularity = clamp(faction.popularity - popLoss, 2, 100);
  player.politics.stability = clamp(player.politics.stability - Math.round(popLoss * 0.4), 0, 100);

  let splitMsg = '';
  if (shiftSeverity >= 10 && faction.seatShare >= 15 && player.politics.factions.length < 7) {
    const splitSeats = Math.max(4, Math.round(faction.seatShare * 0.3));
    const splitPop = Math.max(3, Math.round(faction.popularity * 0.3));
    faction.seatShare = Math.max(2, faction.seatShare - splitSeats);
    faction.popularity = Math.max(2, faction.popularity - splitPop);
    player.politics.factions.push({
      id: `splinter_${next.dayCount}_${player.politics.factions.length}`,
      name: `${faction.shortName} Traditionalist Splinter`,
      shortName: `${faction.shortName}-Trad`,
      inGovernment: false,
      seatShare: splitSeats,
      popularity: splitPop,
      stances: {
        ownership: state.countries[state.playerId].politics.factions.find((f) => f.id === factionId)?.stances.ownership ?? 'state',
        libertiesTarget: state.countries[state.playerId].politics.factions.find((f) => f.id === factionId)?.stances.libertiesTarget ?? 40,
        centralization: faction.stances.centralization,
        militaryPosture: faction.stances.militaryPosture,
      },
    });
    splitMsg = ` A splinter faction (${faction.shortName}-Trad) broke away with ${splitSeats}% seats!`;
  }

  const msg = `${faction.shortName} shifted its platform (-${popLoss} faction popularity).${splitMsg}`;
  recordHistory(next, 'political', msg);
  return {
    state: next,
    result: { ok: true, message: msg, changes: [msg, '-8 Political Capital'] },
  };
}

export function toggleFactionInGovernment(
  state: GameState,
  factionId: string
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const faction = player.politics.factions.find((f) => f.id === factionId);
  if (!faction) {
    return { state, result: { ok: false, message: 'Faction not found.', changes: [] } };
  }
  if (player.politics.politicalCapital < 6) {
    return { state, result: { ok: false, message: 'Requires 6 Political Capital.', changes: [] } };
  }

  const inGovCount = player.politics.factions.filter((f) => f.inGovernment).length;
  if (faction.inGovernment && inGovCount <= 1) {
    return { state, result: { ok: false, message: 'At least one faction must remain in government.', changes: [] } };
  }

  player.politics.politicalCapital -= 6;
  faction.inGovernment = !faction.inGovernment;
  const govSeats = player.politics.factions
    .filter((f) => f.inGovernment)
    .reduce((acc, f) => acc + f.seatShare, 0);

  if (govSeats < 50) {
    player.politics.stability = clamp(player.politics.stability - 5, 0, 100);
  } else {
    player.politics.stability = clamp(player.politics.stability + 2, 0, 100);
  }

  const msg = `${faction.shortName} ${faction.inGovernment ? 'entered' : 'left'} the governing coalition (coalition seats: ${govSeats}%).`;
  recordHistory(next, 'political', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function createCustomFaction(
  state: GameState,
  name: string,
  shortName: string,
  stances: PoliticalFaction['stances']
): { state: GameState; result: ActionResult } {
  const trimmed = name.trim();
  const shortTrim = shortName.trim();
  if (!trimmed || !shortTrim) {
    return { state, result: { ok: false, message: 'Party name and short tag are required.', changes: [] } };
  }
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (player.politics.politicalCapital < 12) {
    return { state, result: { ok: false, message: 'Requires 12 Political Capital.', changes: [] } };
  }
  if (player.politics.factions.length >= 7) {
    return { state, result: { ok: false, message: 'Maximum 7 active factions reached.', changes: [] } };
  }

  player.politics.politicalCapital -= 12;
  const newFaction: PoliticalFaction = {
    id: `custom_${next.dayCount}_${player.politics.factions.length}`,
    name: trimmed,
    shortName: shortTrim.slice(0, 12),
    inGovernment: false,
    seatShare: 4,
    popularity: 8,
    stances,
  };
  player.politics.factions.push(newFaction);
  const msg = `Established new political movement: ${trimmed} (${newFaction.shortName}).`;
  recordHistory(next, 'political', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg, '-12 Political Capital'] } };
}

export function enactConstitution(
  state: GameState,
  constitution: ConstitutionType
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (player.politics.constitution === constitution) {
    return { state, result: { ok: false, message: 'That constitution is already in force.', changes: [] } };
  }
  if (player.politics.politicalCapital < 20) {
    return { state, result: { ok: false, message: 'Constitutional overhaul requires 20 Political Capital.', changes: [] } };
  }

  player.politics.politicalCapital -= 20;
  player.politics.constitution = constitution;

  const changes: string[] = [`Enacted new constitution: ${constitution.replace(/_/g, ' ')}.`];
  if (constitution === 'parliamentary_democracy') {
    player.politics.axes.electoralSystem = 'multiparty';
    player.politics.axes.civilLiberties = Math.max(player.politics.axes.civilLiberties, 75);
    player.politics.legitimacy = clamp(player.politics.legitimacy + 10, 0, 100);
    player.politics.stability = clamp(player.politics.stability - 4, 0, 100);
  } else if (constitution === 'confederation') {
    player.politics.axes.centralization = 'confederal';
    player.politics.axes.electoralSystem = 'multiparty';
    if (next.playerId === 'ussr_1990') {
      for (const rep of Object.values(next.republics)) {
        if (rep.status === 'constituent' || rep.status === 'sovereignty_declared') {
          rep.status = 'confederated';
          rep.unrest = clamp(rep.unrest - 12, 0, 100);
        }
      }
      changes.push('Union restructured into a sovereign confederation (-12 republic unrest).');
    }
  } else if (constitution === 'authoritarian_emergency') {
    player.politics.axes.electoralSystem = 'one_party';
    player.politics.axes.civilLiberties = Math.min(player.politics.axes.civilLiberties, 22);
    player.politics.legitimacy = clamp(player.politics.legitimacy - 14, 0, 100);
    player.politics.unrest = clamp(player.politics.unrest + 10, 0, 100);
  } else if (constitution === 'presidential_republic') {
    player.politics.axes.electoralSystem = 'multiparty';
    player.politics.legitimacy = clamp(player.politics.legitimacy + 6, 0, 100);
  }

  recordHistory(next, 'political', changes[0]);
  return { state: next, result: { ok: true, message: changes[0], changes } };
}

export function callSnapElection(state: GameState): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (player.politics.axes.electoralSystem === 'one_party') {
    return { state, result: { ok: false, message: 'Snap elections are blocked under a one-party system.', changes: [] } };
  }
  if (player.politics.politicalCapital < 10) {
    return { state, result: { ok: false, message: 'Requires 10 Political Capital.', changes: [] } };
  }

  player.politics.politicalCapital -= 10;
  const totalPop = player.politics.factions.reduce((acc, f) => acc + Math.max(1, f.popularity), 0);
  for (const f of player.politics.factions) {
    f.seatShare = Math.max(1, Math.round((Math.max(1, f.popularity) / totalPop) * 100));
  }
  player.politics.legitimacy = clamp(player.politics.legitimacy + 8, 0, 100);
  player.politics.unrest = clamp(player.politics.unrest - 6, 0, 100);
  player.politics.nextElectionDay = next.dayCount + 365 * 4;

  const leader = [...player.politics.factions].sort((a, b) => b.seatShare - a.seatShare)[0];
  const msg = `Snap election held: ${leader?.shortName ?? 'Plurality'} led with ${leader?.seatShare ?? 0}% of seats (+8 Legitimacy, -6 Unrest).`;
  recordHistory(next, 'political', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export type ReferendumTopic =
  | 'sovereignty_mandate'
  | 'confederal_union'
  | 'market_transition'
  | 'eu_nato_mandate';

export function callReferendum(
  state: GameState,
  topic: ReferendumTopic
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (player.politics.politicalCapital < 12) {
    return { state, result: { ok: false, message: 'National referendum requires 12 Political Capital.', changes: [] } };
  }
  player.politics.politicalCapital -= 12;

  let msg = '';
  if (topic === 'sovereignty_mandate') {
    const passed = player.politics.legitimacy >= 45;
    if (passed) {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 10, 0, 100);
      player.politics.stability = clamp(player.politics.stability + 5, 0, 100);
      msg = 'Sovereignty Referendum PASSED (+10 Legitimacy, +5 Stability).';
    } else {
      player.politics.stability = clamp(player.politics.stability - 8, 0, 100);
      msg = 'Sovereignty Referendum failed due to low legitimacy (-8 Stability).';
    }
  } else if (topic === 'confederal_union') {
    const passed = player.politics.legitimacy >= 40;
    if (passed) {
      player.politics.axes.centralization = 'confederal';
      player.politics.legitimacy = clamp(player.politics.legitimacy + 8, 0, 100);
      for (const rep of Object.values(next.republics)) {
        if (rep.status !== 'independent') rep.unrest = clamp(rep.unrest - 10, 0, 100);
      }
      msg = 'Union Referendum PASSED: Confederal mandate (-10 republic unrest, +8 Legitimacy).';
    } else {
      player.politics.unrest = clamp(player.politics.unrest + 8, 0, 100);
      msg = 'Union Referendum rejected (+8 Unrest).';
    }
  } else if (topic === 'market_transition') {
    player.politics.axes.ownership = 'mixed';
    player.politics.legitimacy = clamp(player.politics.legitimacy + 5, 0, 100);
    player.economy.goodsSupply = clamp(player.economy.goodsSupply + 6, 0, 100);
    msg = 'Economic Reform Referendum backed a Mixed Market transition (+6 Goods Supply, +5 Legitimacy).';
  } else {
    const passed = player.politics.axes.civilLiberties >= 60;
    if (passed) {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 8, 0, 100);
      for (const rel of Object.values(next.relations)) {
        const t = next.countries[rel.targetId];
        if (t && (t.blocs.includes('eu') || t.blocs.includes('nato'))) {
          rel.stance = clamp(rel.stance + 6, -100, 100);
        }
      }
      msg = 'Euro-Atlantic Integration Referendum PASSED (+8 Legitimacy, +6 EU/NATO stance).';
    } else {
      player.politics.stability = clamp(player.politics.stability - 6, 0, 100);
      msg = 'Integration Referendum failed while Civil Liberties < 60 (-6 Stability).';
    }
  }

  recordHistory(next, 'political', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function orderSecurityCrackdown(state: GameState): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (player.politics.politicalCapital < 10) {
    return { state, result: { ok: false, message: 'Requires 10 Political Capital.', changes: [] } };
  }
  player.politics.politicalCapital -= 10;

  if (player.politics.armyLoyalty < 42) {
    player.politics.stability = clamp(player.politics.stability - 12, 0, 100);
    player.politics.legitimacy = clamp(player.politics.legitimacy - 10, 0, 100);
    const msg = 'Security forces refused crackdown orders due to low loyalty (-12 Stability, -10 Legitimacy)!';
    recordHistory(next, 'crisis', msg);
    return { state: next, result: { ok: false, message: msg, changes: [msg] } };
  }

  player.politics.axes.civilLiberties = clamp(player.politics.axes.civilLiberties - 14, 0, 100);
  player.politics.unrest = clamp(player.politics.unrest - 16, 0, 100);
  player.politics.legitimacy = clamp(player.politics.legitimacy - 10, 0, 100);
  player.politics.armyLoyalty = clamp(player.politics.armyLoyalty - 4, 0, 100);

  for (const rel of Object.values(next.relations)) {
    const target = next.countries[rel.targetId];
    if (target && target.politics.axes.civilLiberties >= 70) {
      rel.stance = clamp(rel.stance - 12, -100, 100);
    }
  }

  const msg = 'Security crackdown executed (-16 Unrest, -14 Civil Liberties, -10 Legitimacy, -12 Western stance).';
  recordHistory(next, 'political', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function setTaxRate(
  state: GameState,
  taxRatePct: number
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const clamped = clamp(Math.round(taxRatePct), 10, 65);
  player.economy.taxRatePct = clamped;
  const msg = `Tax rate set to ${clamped}% of GDP.`;
  recordHistory(next, 'economic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function setBudgetAllocation(
  state: GameState,
  budgets: BudgetAllocation
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  player.economy.budgets = {
    servicesPct: clamp(Math.round(budgets.servicesPct), 5, 45),
    infraPct: clamp(Math.round(budgets.infraPct), 2, 35),
    militaryPct: clamp(Math.round(budgets.militaryPct), 1, 35),
    subsidiesPct: clamp(Math.round(budgets.subsidiesPct), 0, 35),
  };
  const msg = `Updated budget shares (Services ${player.economy.budgets.servicesPct}%, Infra ${player.economy.budgets.infraPct}%, Military ${player.economy.budgets.militaryPct}%, Subsidies ${player.economy.budgets.subsidiesPct}%).`;
  recordHistory(next, 'economic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function borrowOrRepayDebt(
  state: GameState,
  deltaBn: number
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (deltaBn > 0) {
    if (player.economy.inDefault) {
      return { state, result: { ok: false, message: 'Cannot issue new market debt while in sovereign default.', changes: [] } };
    }
    const maxBorrow = Math.max(1, Number((player.economy.gdpBn * 0.15).toFixed(1)));
    const amount = Math.min(deltaBn, maxBorrow);
    player.economy.debtBn = Number((player.economy.debtBn + amount).toFixed(2));
    player.economy.treasuryBn = Number((player.economy.treasuryBn + amount).toFixed(2));
    const msg = `Issued $${amount.toFixed(1)}B in sovereign bonds.`;
    recordHistory(next, 'economic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  } else {
    const repay = Math.min(Math.abs(deltaBn), player.economy.treasuryBn, player.economy.debtBn);
    if (repay <= 0.05) {
      return { state, result: { ok: false, message: 'Insufficient treasury or zero debt to repay.', changes: [] } };
    }
    player.economy.debtBn = Number((player.economy.debtBn - repay).toFixed(2));
    player.economy.treasuryBn = Number((player.economy.treasuryBn - repay).toFixed(2));
    const msg = `Repaid $${repay.toFixed(1)}B of sovereign debt.`;
    recordHistory(next, 'economic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }
}

export function restructureDebt(state: GameState): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  if (!player.economy.inDefault && player.economy.debtBn < player.economy.gdpBn * 0.9) {
    return { state, result: { ok: false, message: 'Debt restructuring is only available in default or severe debt distress (>90% GDP).', changes: [] } };
  }
  if (player.politics.politicalCapital < 15) {
    return { state, result: { ok: false, message: 'Requires 15 Political Capital.', changes: [] } };
  }
  player.politics.politicalCapital -= 15;
  const cut = Number((player.economy.debtBn * 0.4).toFixed(2));
  player.economy.debtBn = Number((player.economy.debtBn - cut).toFixed(2));
  player.economy.inDefault = false;
  player.economy.inflationPct = clamp(player.economy.inflationPct + 8, 0, 500);
  player.politics.stability = clamp(player.politics.stability - 8, 0, 100);
  const msg = `Restructured sovereign debt (-$${cut.toFixed(1)}B principal, exited default; +8% inflation, -8 Stability).`;
  recordHistory(next, 'economic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function previewRecognition(
  state: GameState,
  targetId: string
): RecognitionPreview {
  const player = state.countries[state.playerId];
  const rel = state.relations[targetId];
  const target = state.countries[targetId];
  if (!rel || !target || state.playerId !== 'lithuania_1990') {
    return {
      eligibleNow: false,
      alreadyRecognized: true,
      score: 0,
      threshold: 0,
      likelihood: 'Recognized',
      factors: [],
    };
  }
  if (rel.recognizedPlayer) {
    return {
      eligibleNow: true,
      alreadyRecognized: true,
      score: 100,
      threshold: 0,
      likelihood: 'Recognized',
      factors: ['Already formally recognized'],
    };
  }

  const ussr = state.countries['ussr_1990'];
  const ussrFactor = ussr && ussr.politics.stability < 35 ? 25 : 0;
  const libBonus = Math.round((player.politics.axes.civilLiberties - 50) * 0.4);
  const stabBonus = Math.round((player.politics.stability - 40) * 0.3);
  const score = Math.round(rel.stance + libBonus + stabBonus + ussrFactor);
  const threshold = targetId === 'ussr_1990' ? 95 : targetId === 'iceland_1990' ? 48 : 62;
  const diff = score - threshold;

  const likelihood: RecognitionPreview['likelihood'] =
    diff >= 0 ? 'Likely' : diff >= -12 ? 'Uncertain' : 'Unlikely';

  const factors = [
    `Stance: ${rel.stance >= 0 ? '+' : ''}${Math.round(rel.stance)}`,
    `Liberties: ${libBonus >= 0 ? '+' : ''}${libBonus}`,
    `Stability: ${stabBonus >= 0 ? '+' : ''}${stabBonus}`,
  ];
  if (ussrFactor > 0) factors.push(`Moscow Weakness: +${ussrFactor}`);

  return {
    eligibleNow: diff >= 0,
    alreadyRecognized: false,
    score,
    threshold,
    likelihood,
    factors,
  };
}

export function previewBlocEligibility(
  state: GameState,
  blocId: BlocId
): { eligible: boolean; isMember: boolean; reasons: string[] } {
  const player = state.countries[state.playerId];
  const isMember = player.blocs.includes(blocId);
  if (isMember) return { eligible: true, isMember: true, reasons: [] };

  const reasons: string[] = [];
  if (blocId === 'eu' || blocId === 'nato') {
    if (player.politics.axes.civilLiberties < 68) {
      reasons.push(`Needs Civil Liberties >= 68 (currently ${Math.round(player.politics.axes.civilLiberties)})`);
    }
    if (player.politics.axes.electoralSystem !== 'multiparty') {
      reasons.push('Needs Multiparty Democracy');
    }
    if (state.playerId === 'lithuania_1990') {
      const ltRep = state.republics['lithuania_1990'];
      if (ltRep && ltRep.status !== 'independent') {
        reasons.push('Needs recognized independence from Moscow');
      }
    }
  }
  if (blocId === 'new_union' && state.playerId === 'ussr_1990') {
    if (player.politics.axes.centralization === 'unitary') {
      reasons.push('Requires Federal, Confederal, or Decentralized model');
    }
  }
  return { eligible: reasons.length === 0, isMember: false, reasons };
}

export function seekRecognition(
  state: GameState,
  targetId: string
): { state: GameState; result: ActionResult } {
  if (state.playerId !== 'lithuania_1990') {
    return { state, result: { ok: false, message: 'Only Lithuania needs to campaign for diplomatic recognition.', changes: [] } };
  }
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Target country not found.', changes: [] } };
  }
  if (rel.recognizedPlayer) {
    return { state, result: { ok: false, message: `${target.name} has already recognized Lithuania.`, changes: [] } };
  }
  if (player.politics.politicalCapital < 5) {
    return { state, result: { ok: false, message: 'Requires 5 Political Capital.', changes: [] } };
  }

  player.politics.politicalCapital -= 5;
  const ussr = next.countries['ussr_1990'];
  const ussrFactor = ussr && ussr.politics.stability < 35 ? 25 : 0;
  const score =
    rel.stance +
    (player.politics.axes.civilLiberties - 50) * 0.4 +
    (player.politics.stability - 40) * 0.3 +
    ussrFactor;

  const threshold = targetId === 'ussr_1990' ? 95 : targetId === 'iceland_1990' ? 48 : 62;
  if (score >= threshold) {
    rel.recognizedPlayer = true;
    rel.stance = clamp(rel.stance + 14, -100, 100);
    player.politics.legitimacy = clamp(player.politics.legitimacy + 3, 0, 100);
    player.economy.goodsSupply = clamp(player.economy.goodsSupply + 1.5, 0, 100);
    const msg = `${target.name} formally recognized the Republic of Lithuania (+3 Legitimacy, +1.5 Goods Supply, unlocks Trade & Credit)!`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }

  rel.stance = clamp(rel.stance + 6, -100, 100);
  const msg = `${target.name} declined formal recognition for now, citing Moscow tensions (+6 Stance).`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function toggleTradePact(
  state: GameState,
  targetId: string
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Country not found.', changes: [] } };
  }
  if (rel.atWar || rel.blockadeFromTarget || rel.blockadeOnTarget) {
    return { state, result: { ok: false, message: 'Cannot maintain a trade pact during war or blockade.', changes: [] } };
  }
  if (!rel.tradePact) {
    if (next.playerId === 'lithuania_1990' && !rel.recognizedPlayer && targetId !== 'ussr_1990') {
      return { state, result: { ok: false, message: `${target.name} requires diplomatic recognition before signing a trade treaty.`, changes: [] } };
    }
    if (rel.stance < 15) {
      return { state, result: { ok: false, message: `${target.name} requires at least +15 Stance for a trade pact.`, changes: [] } };
    }
    rel.tradePact = true;
    rel.stance = clamp(rel.stance + 8, -100, 100);
    const msg = `Signed bilateral trade agreement with ${target.name}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  } else {
    rel.tradePact = false;
    rel.stance = clamp(rel.stance - 10, -100, 100);
    const msg = `Terminated trade agreement with ${target.name}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }
}

export function toggleEnergyDeal(
  state: GameState,
  targetId: string
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Country not found.', changes: [] } };
  }
  if (!rel.energyDeal) {
    if (rel.stance < 20 || rel.blockadeFromTarget) {
      return { state, result: { ok: false, message: `${target.name} refuses an energy corridor while stance < +20 or under blockade.`, changes: [] } };
    }
    if (player.economy.treasuryBn < 0.25) {
      return { state, result: { ok: false, message: 'Requires $0.25B upfront transit/import reserve.', changes: [] } };
    }
    player.economy.treasuryBn = Number((player.economy.treasuryBn - 0.25).toFixed(2));
    rel.energyDeal = true;
    player.economy.energySupply = clamp(player.economy.energySupply + 10, 0, 100);
    const msg = `Established energy supply deal with ${target.name} (+10 Energy Supply, -$0.25B).`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  } else {
    rel.energyDeal = false;
    rel.stance = clamp(rel.stance - 12, -100, 100);
    const msg = `Cancelled energy supply deal with ${target.name}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }
}

export function toggleSanctions(
  state: GameState,
  targetId: string,
  impose: boolean
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Country not found.', changes: [] } };
  }
  rel.sanctionsOnTarget = impose;
  if (impose) {
    rel.tradePact = false;
    rel.stance = clamp(rel.stance - 25, -100, 100);
  } else {
    rel.stance = clamp(rel.stance + 8, -100, 100);
  }
  const msg = `${impose ? 'Imposed sanctions on' : 'Lifted sanctions against'} ${target.name}.`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function requestFinancialAid(
  state: GameState,
  targetId: string
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Country not found.', changes: [] } };
  }
  if (target.economy.gdpBn < 200) {
    return { state, result: { ok: false, message: `${target.name} lacks the fiscal capacity for major foreign loans.`, changes: [] } };
  }
  if (rel.stance < 30) {
    return { state, result: { ok: false, message: `${target.name} requires at least +30 Stance to extend credit.`, changes: [] } };
  }
  if (player.politics.politicalCapital < 5) {
    return { state, result: { ok: false, message: 'Requires 5 Political Capital.', changes: [] } };
  }
  player.politics.politicalCapital -= 5;
  const loanBn = next.playerId === 'lithuania_1990' ? 0.6 : 8.0;
  player.economy.treasuryBn = Number((player.economy.treasuryBn + loanBn).toFixed(2));
  player.economy.debtBn = Number((player.economy.debtBn + loanBn).toFixed(2));
  rel.loanBalanceBn = Number((rel.loanBalanceBn + loanBn).toFixed(2));
  const msg = `Secured $${loanBn.toFixed(1)}B stabilization credit line from ${target.name}.`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function proposeSecurityGuarantee(
  state: GameState,
  targetId: string
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Country not found.', changes: [] } };
  }
  if (rel.securityGuarantee) {
    return { state, result: { ok: false, message: `Security guarantee with ${target.name} is already active.`, changes: [] } };
  }
  if (rel.stance < 55 || (next.playerId === 'lithuania_1990' && !rel.recognizedPlayer)) {
    return { state, result: { ok: false, message: `${target.name} requires formal recognition and Stance >= +55 for security guarantees.`, changes: [] } };
  }
  rel.securityGuarantee = true;
  rel.stance = clamp(rel.stance + 10, -100, 100);
  const msg = `Established bilateral security guarantee with ${target.name}.`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function applyOrLeaveBloc(
  state: GameState,
  blocId: BlocId,
  join: boolean
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const members = next.blocMembers[blocId];

  if (!join) {
    if (!player.blocs.includes(blocId)) {
      return { state, result: { ok: false, message: 'Not currently a member of that bloc.', changes: [] } };
    }
    player.blocs = player.blocs.filter((b) => b !== blocId);
    next.blocMembers[blocId] = members.filter((id) => id !== next.playerId);
    const msg = `${player.name} withdrew from ${blocId.toUpperCase()}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }

  if (player.blocs.includes(blocId)) {
    return { state, result: { ok: false, message: 'Already a member of this bloc.', changes: [] } };
  }

  if (blocId === 'eu' || blocId === 'nato') {
    if (player.politics.axes.civilLiberties < 68 || player.politics.axes.electoralSystem !== 'multiparty') {
      return { state, result: { ok: false, message: `${blocId.toUpperCase()} accession requires multiparty democracy and Civil Liberties >= 68.`, changes: [] } };
    }
    if (next.playerId === 'lithuania_1990') {
      const ussrRep = next.republics['lithuania_1990'];
      if (ussrRep && ussrRep.status !== 'independent') {
        return { state, result: { ok: false, message: `${blocId.toUpperCase()} requires recognized sovereign independence from Moscow first.`, changes: [] } };
      }
    }
  }
  if (blocId === 'new_union' && next.playerId === 'ussr_1990') {
    if (player.politics.axes.centralization === 'unitary') {
      return { state, result: { ok: false, message: 'A New Union Treaty requires federal or confederal decentralization.', changes: [] } };
    }
  }

  player.blocs.push(blocId);
  if (!members.includes(next.playerId)) members.push(next.playerId);
  const msg = `${player.name} joined ${blocId.toUpperCase()}.`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function negotiateRepublic(
  state: GameState,
  republicId: string,
  action: 'autonomy' | 'confederation' | 'blockade' | 'lift_blockade' | 'recognize_independence'
): { state: GameState; result: ActionResult } {
  if (state.playerId !== 'ussr_1990') {
    return { state, result: { ok: false, message: 'Only the Soviet Union can directly administer Union republics.', changes: [] } };
  }
  const next = cloneForAction(state);
  const player = next.countries['ussr_1990'];
  const rep = next.republics[republicId];
  if (!rep) {
    return { state, result: { ok: false, message: 'Republic not found.', changes: [] } };
  }

  if (action === 'blockade') {
    rep.blockadedByMoscow = true;
    rep.unrest = clamp(rep.unrest + 8, 0, 100);
    rep.proIndependence = clamp(rep.proIndependence + 5, 0, 100);
    if (republicId === 'lithuania_1990' && next.relations['lithuania_1990']) {
      next.relations['lithuania_1990'].blockadeOnTarget = true;
      next.relations['lithuania_1990'].energyDeal = false;
    }
    const msg = `Moscow imposed an economic and energy blockade on ${rep.name}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }

  if (action === 'lift_blockade') {
    rep.blockadedByMoscow = false;
    rep.unrest = clamp(rep.unrest - 4, 0, 100);
    if (republicId === 'lithuania_1990' && next.relations['lithuania_1990']) {
      next.relations['lithuania_1990'].blockadeOnTarget = false;
    }
    const msg = `Moscow lifted the economic blockade on ${rep.name}.`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }

  if (action === 'autonomy' || action === 'confederation') {
    if (rep.status === 'independent') {
      return { state, result: { ok: false, message: `${rep.name} is already independent.`, changes: [] } };
    }
    if (player.politics.politicalCapital < 8) {
      return { state, result: { ok: false, message: 'Requires 8 Political Capital.', changes: [] } };
    }
    player.politics.politicalCapital -= 8;
    rep.status = action === 'confederation' ? 'confederated' : 'constituent';
    rep.unrest = clamp(rep.unrest - (action === 'confederation' ? 18 : 14), 0, 100);
    rep.proIndependence = clamp(rep.proIndependence - (action === 'confederation' ? 14 : 9), 0, 100);
    if (action === 'confederation') {
      player.politics.legitimacy = clamp(player.politics.legitimacy + 3, 0, 100);
    }
    const msg = `Negotiated ${action} agreement with ${rep.name} (restores Union tax flow, lowers unrest & separatism).`;
    recordHistory(next, 'diplomatic', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  }

  // recognize_independence
  if (rep.status === 'independent') {
    return { state, result: { ok: false, message: `${rep.name} is already recognized as independent.`, changes: [] } };
  }
  rep.status = 'independent';
  rep.blockadedByMoscow = false;
  activateSuccessorCountry(next, rep);
  player.economy.gdpBn = Number((player.economy.gdpBn * (1 - rep.gdpSharePct / 100)).toFixed(1));
  player.economy.populationM = Number((player.economy.populationM - rep.populationM).toFixed(2));
  if (republicId === 'lithuania_1990' && next.relations['lithuania_1990']) {
    next.relations['lithuania_1990'].blockadeOnTarget = false;
    next.relations['lithuania_1990'].stance = clamp(next.relations['lithuania_1990'].stance + 35, -100, 100);
  }
  for (const rel of Object.values(next.relations)) {
    const t = next.countries[rel.targetId];
    if (t && t.politics.axes.civilLiberties >= 70) {
      rel.stance = clamp(rel.stance + 10, -100, 100);
    }
  }
  const msg = `USSR formally recognized the independence of ${rep.name} (-${rep.gdpSharePct}% Union GDP, +10 Western stance).`;
  recordHistory(next, 'diplomatic', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}

export function declareOrEndWar(
  state: GameState,
  targetId: string,
  declare: boolean
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target) {
    return { state, result: { ok: false, message: 'Target country not found.', changes: [] } };
  }
  if (declare) {
    if (rel.atWar) return { state, result: { ok: false, message: 'Already at war.', changes: [] } };
    rel.atWar = true;
    rel.tradePact = false;
    rel.energyDeal = false;
    rel.stance = -100;
    player.politics.stability = clamp(player.politics.stability - 12, 0, 100);
    if (target.military.nuclearDeterrent && player.military.nuclearDeterrent) {
      player.politics.stability = clamp(player.politics.stability - 20, 0, 100);
    }
    let alliedSanctions = 0;
    for (const bloc of target.blocs) {
      if (bloc === 'nato' || bloc === 'warsaw_pact' || bloc === 'eu') {
        for (const memberId of next.blocMembers[bloc] ?? []) {
          const mRel = next.relations[memberId];
          if (mRel && memberId !== next.playerId) {
            mRel.sanctionsFromTarget = true;
            mRel.tradePact = false;
            mRel.stance = clamp(mRel.stance - 30, -100, 100);
            alliedSanctions += 1;
          }
        }
      }
    }
    const msg = `Armed conflict initiated with ${target.name}!${alliedSanctions > 0 ? ` (${alliedSanctions} bloc allies imposed sanctions)` : ''}`;
    recordHistory(next, 'military', msg);
    return { state: next, result: { ok: true, message: msg, changes: [msg] } };
  } else {
    return negotiatePeaceTreaty(state, targetId, 'white_peace');
  }
}

export type PeaceTerm = 'white_peace' | 'reparations' | 'force_recognition' | 'trade_access';

export function negotiatePeaceTreaty(
  state: GameState,
  targetId: string,
  term: PeaceTerm
): { state: GameState; result: ActionResult } {
  const next = cloneForAction(state);
  const player = next.countries[next.playerId];
  const rel = next.relations[targetId];
  const target = next.countries[targetId];
  if (!rel || !target || !rel.atWar) {
    return { state, result: { ok: false, message: 'Not currently at war with this country.', changes: [] } };
  }

  if (term === 'reparations' && rel.warScore < 15) {
    return { state, result: { ok: false, message: 'War Reparations require War Score >= +15.', changes: [] } };
  }
  if (term === 'force_recognition' && rel.warScore < 25) {
    return { state, result: { ok: false, message: 'Forced Recognition & Lifting Blockade requires War Score >= +25.', changes: [] } };
  }
  if (term === 'trade_access' && rel.warScore < 10) {
    return { state, result: { ok: false, message: 'Forced Trade Access requires War Score >= +10.', changes: [] } };
  }

  rel.atWar = false;
  let msg = `Signed peace treaty with ${target.name}`;

  if (term === 'reparations') {
    const repBn = Number(Math.max(0.5, Math.min(25, target.economy.gdpBn * 0.04)).toFixed(2));
    player.economy.treasuryBn = Number((player.economy.treasuryBn + repBn).toFixed(2));
    msg = `Peace Treaty with ${target.name}: Collected $${repBn.toFixed(1)}B in war reparations.`;
  } else if (term === 'force_recognition') {
    rel.recognizedPlayer = true;
    rel.blockadeFromTarget = false;
    rel.sanctionsFromTarget = false;
    player.politics.legitimacy = clamp(player.politics.legitimacy + 8, 0, 100);
    msg = `Peace Treaty with ${target.name}: Secured formal recognition & lifted blockades (+8 Legitimacy).`;
  } else if (term === 'trade_access') {
    rel.tradePact = true;
    rel.energyDeal = true;
    msg = `Peace Treaty with ${target.name}: Secured bilateral trade & energy access.`;
  } else if (rel.warScore <= -20) {
    const indemnity = Number(Math.max(0.2, player.economy.gdpBn * 0.02).toFixed(2));
    player.economy.treasuryBn = Number(Math.max(0, player.economy.treasuryBn - indemnity).toFixed(2));
    msg = `Signed unfavorable peace with ${target.name} (-$${indemnity.toFixed(1)}B indemnity).`;
  } else {
    msg = `Signed white peace ceasefire with ${target.name}.`;
  }

  rel.warScore = 0;
  rel.stance = clamp(rel.stance + 25, -100, 100);
  recordHistory(next, 'military', msg);
  return { state: next, result: { ok: true, message: msg, changes: [msg] } };
}
