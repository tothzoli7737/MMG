import type { SimDate } from './calendar';

export type PlayableCountryId = 'lithuania_1990' | 'ussr_1990';
export type SpeedSetting = 0 | 1 | 2 | 5 | 10;

export type OwnershipModel = 'state' | 'mixed' | 'private';
export type CentralizationModel = 'unitary' | 'federal' | 'confederal' | 'decentralized';
export type MilitaryPosture = 'pacifist' | 'defensive' | 'interventionist';
export type ElectoralSystem = 'one_party' | 'managed' | 'multiparty' | 'direct_assembly';
export type ConstitutionType =
  | 'soviet_one_party'
  | 'presidential_republic'
  | 'parliamentary_democracy'
  | 'confederation'
  | 'authoritarian_emergency';

export type InfraGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type BlocId = 'warsaw_pact' | 'comecon' | 'eu' | 'nato' | 'new_union';

export interface PolicyAxes {
  ownership: OwnershipModel;
  civilLiberties: number; // 0..100
  centralization: CentralizationModel;
  militaryPosture: MilitaryPosture;
  electoralSystem: ElectoralSystem;
}

export interface PoliticalFaction {
  id: string;
  name: string;
  shortName: string;
  inGovernment: boolean;
  seatShare: number; // 0..100
  popularity: number; // 0..100
  stances: {
    ownership: OwnershipModel;
    libertiesTarget: number; // 0..100
    centralization: CentralizationModel;
    militaryPosture: MilitaryPosture;
  };
}

export interface PoliticalState {
  constitution: ConstitutionType;
  axes: PolicyAxes;
  stability: number; // 0..100
  legitimacy: number; // 0..100
  unrest: number; // 0..100
  armyLoyalty: number; // 0..100
  politicalCapital: number; // 0..100 resource spent on major reforms/actions
  factions: PoliticalFaction[];
  nextElectionDay: number;
}

export interface BudgetAllocation {
  servicesPct: number; // 0..50
  infraPct: number; // 0..40
  militaryPct: number; // 0..40
  subsidiesPct: number; // 0..40
}

export interface EconomyState {
  gdpBn: number;
  annualGrowthPct: number;
  inflationPct: number;
  unemploymentPct: number;
  treasuryBn: number;
  debtBn: number;
  inDefault: boolean;
  taxRatePct: number; // 10..65
  budgets: BudgetAllocation;
  energySupply: number; // 0..100
  goodsSupply: number; // 0..100
  infraScore: number; // 0..100
  infraGrade: InfraGrade;
  populationM: number;
  dataNote: string;
}

export interface MilitaryState {
  power: number; // 0..100
  readiness: number; // 0..100
  nuclearDeterrent: boolean;
}

export type RepublicStatus =
  | 'constituent'
  | 'sovereignty_declared'
  | 'breakaway_contested'
  | 'confederated'
  | 'independent';

export interface SovietRepublicState {
  id: string; // matches successor/overlay entity id e.g. 'estonia_1991', 'lithuania_1990'
  name: string;
  status: RepublicStatus;
  unrest: number; // 0..100
  proIndependence: number; // 0..100
  populationM: number;
  gdpSharePct: number;
  isBaltic: boolean;
  /** Whether Moscow is actively enforcing an economic/energy blockade on this republic */
  blockadedByMoscow: boolean;
}

export interface BilateralRelation {
  targetId: string;
  stance: number; // -100..100
  recognizedPlayer: boolean;
  tradePact: boolean;
  energyDeal: boolean;
  sanctionsOnTarget: boolean;
  sanctionsFromTarget: boolean;
  blockadeOnTarget: boolean;
  blockadeFromTarget: boolean;
  securityGuarantee: boolean;
  alliance: boolean;
  atWar: boolean;
  warScore: number; // -100..100 (positive favors player)
  loanBalanceBn: number; // positive = player owes target, negative = target owes player
}

export interface CountrySimState {
  id: string;
  name: string;
  tier: 'player' | 'tier1' | 'tier2';
  politics: PoliticalState;
  economy: EconomyState;
  military: MilitaryState;
  blocs: BlocId[];
}

export type NotificationCategory =
  | 'political'
  | 'diplomatic'
  | 'economic'
  | 'military'
  | 'crisis';

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  effectsSummary: string;
}

export interface SimNotification {
  id: string;
  dayCount: number;
  date: SimDate;
  title: string;
  body: string;
  category: NotificationCategory;
  severity: 'info' | 'warning' | 'critical';
  affectedIds: string[];
  requiresDecision: boolean;
  resolved: boolean;
  chosenOptionId?: string;
  choices?: EventChoice[];
}

export interface HistoryLogEntry {
  dayCount: number;
  date: SimDate;
  category: NotificationCategory;
  summary: string;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  changes: string[];
}

export interface MonthlySnapshot {
  dayCount: number;
  date: SimDate;
  gdpBn: number;
  inflationPct: number;
  stability: number;
  legitimacy: number;
  recognizedCount: number;
  energySupply: number;
  goodsSupply: number;
}

export interface EconomyBreakdown {
  monthlyGdpBn: number;
  revenueBn: number;
  programSpendBn: number;
  interestBn: number;
  netBalanceBn: number;
  withheldRevenuePct: number;
}

export interface SovereigntyMilestone {
  id: string;
  label: string;
  done: boolean;
  detail: string;
}

export interface SovereigntyProgress {
  scorePct: number;
  milestones: SovereigntyMilestone[];
}

export interface ActivePressure {
  label: string;
  impact: string;
  severity: 'good' | 'warn' | 'bad';
}

export interface RecognitionPreview {
  eligibleNow: boolean;
  alreadyRecognized: boolean;
  score: number;
  threshold: number;
  likelihood: 'Recognized' | 'Likely' | 'Uncertain' | 'Unlikely';
  factors: string[];
}

export interface GameSettings {
  autoPauseOnCrisesOnly: boolean;
  autosaveIntervalMonths: 0 | 1 | 3;
}

export interface CampaignSummary {
  playerName: string;
  startGdpBn: number;
  endGdpBn: number;
  peakInflationPct: number;
  stability: number;
  legitimacy: number;
  recognitionsCount: number;
  independentRepublicsCount: number;
  blocsJoined: BlocId[];
  highlights: HistoryLogEntry[];
}

export interface GameState {
  version: number;
  playerId: PlayableCountryId;
  date: SimDate;
  dayCount: number;
  speed: SpeedSetting;
  endlessMode: boolean;
  arcCompleted: boolean;
  gameOverReason?: string;
  countries: Record<string, CountrySimState>;
  republics: Record<string, SovietRepublicState>;
  relations: Record<string, BilateralRelation>; // keyed by non-player country id (relative to player)
  blocMembers: Record<BlocId, string[]>;
  triggeredEventIds: string[];
  notifications: SimNotification[];
  historyLog: HistoryLogEntry[];
  historySnapshots: MonthlySnapshot[];
  /** Deterministic PRNG state for reproducible runs & save/load */
  rngState: number;
}
