import { BASELINE_1990_BY_ID } from './baseline1990';
import { START_DATE } from './calendar';
import type {
  BilateralRelation,
  BlocId,
  CountrySimState,
  GameState,
  InfraGrade,
  PlayableCountryId,
  SovietRepublicState,
} from './types';

export function gradeFromScore(score: number): InfraGrade {
  if (score >= 90) return 'S';
  if (score >= 78) return 'A';
  if (score >= 65) return 'B';
  if (score >= 50) return 'C';
  if (score >= 35) return 'D';
  if (score >= 20) return 'E';
  return 'F';
}

export function makeDefaultTier1Country(
  id: string,
  name: string,
  opts: {
    gdpBn: number;
    popM: number;
    growth: number;
    inflation: number;
    unemp: number;
    debtBn: number;
    power: number;
    nuclear?: boolean;
    liberties: number;
    ownership: 'state' | 'mixed' | 'private';
    blocs: BlocId[];
    infraScore: number;
    energySupply?: number;
  }
): CountrySimState {
  return {
    id,
    name,
    tier: 'tier1',
    politics: {
      constitution: opts.liberties >= 70 ? 'parliamentary_democracy' : 'soviet_one_party',
      axes: {
        ownership: opts.ownership,
        civilLiberties: opts.liberties,
        centralization: opts.liberties >= 70 ? 'federal' : 'unitary',
        militaryPosture: opts.power >= 75 ? 'interventionist' : 'defensive',
        electoralSystem: opts.liberties >= 70 ? 'multiparty' : 'one_party',
      },
      stability: 74,
      legitimacy: opts.liberties >= 70 ? 78 : 55,
      unrest: 18,
      armyLoyalty: 82,
      politicalCapital: 50,
      factions: [
        {
          id: `${id}_gov`,
          name: `${name} Governing Coalition`,
          shortName: 'Gov',
          inGovernment: true,
          seatShare: 58,
          popularity: 52,
          stances: {
            ownership: opts.ownership,
            libertiesTarget: opts.liberties,
            centralization: 'federal',
            militaryPosture: 'defensive',
          },
        },
      ],
      nextElectionDay: 365 * 2,
    },
    economy: {
      gdpBn: opts.gdpBn,
      annualGrowthPct: opts.growth,
      inflationPct: opts.inflation,
      unemploymentPct: opts.unemp,
      treasuryBn: Number((opts.gdpBn * 0.04).toFixed(1)),
      debtBn: opts.debtBn,
      inDefault: false,
      taxRatePct: 32,
      budgets: { servicesPct: 20, infraPct: 12, militaryPct: 8, subsidiesPct: 8 },
      energySupply: opts.energySupply ?? 82,
      goodsSupply: 84,
      infraScore: opts.infraScore,
      infraGrade: gradeFromScore(opts.infraScore),
      populationM: opts.popM,
      dataNote: '1990 baseline estimate for Tier-1 stakeholder AI.',
    },
    military: {
      power: opts.power,
      readiness: 78,
      nuclearDeterrent: Boolean(opts.nuclear),
    },
    blocs: [...opts.blocs],
  };
}

function createLithuaniaPlayer(): CountrySimState {
  return {
    id: 'lithuania_1990',
    name: 'Lithuania',
    tier: 'player',
    politics: {
      constitution: 'parliamentary_democracy',
      axes: {
        ownership: 'state',
        civilLiberties: 72,
        centralization: 'unitary',
        militaryPosture: 'defensive',
        electoralSystem: 'multiparty',
      },
      stability: 58,
      legitimacy: 76,
      unrest: 30,
      armyLoyalty: 42,
      politicalCapital: 55,
      factions: [
        {
          id: 'sajudis',
          name: 'Sąjūdis Reform Movement',
          shortName: 'Sąjūdis',
          inGovernment: true,
          seatShare: 68,
          popularity: 64,
          stances: {
            ownership: 'mixed',
            libertiesTarget: 85,
            centralization: 'unitary',
            militaryPosture: 'defensive',
          },
        },
        {
          id: 'cpl_pro_indep',
          name: 'Independent Communist Party (LDDP)',
          shortName: 'LDDP',
          inGovernment: false,
          seatShare: 18,
          popularity: 20,
          stances: {
            ownership: 'mixed',
            libertiesTarget: 68,
            centralization: 'unitary',
            militaryPosture: 'defensive',
          },
        },
        {
          id: 'yedinstvo',
          name: 'CPSU Platform / Yedinstvo',
          shortName: 'Yedinstvo',
          inGovernment: false,
          seatShare: 8,
          popularity: 10,
          stances: {
            ownership: 'state',
            libertiesTarget: 28,
            centralization: 'federal',
            militaryPosture: 'defensive',
          },
        },
        {
          id: 'national_union',
          name: 'Lithuanian Nationalist Union',
          shortName: 'LTS',
          inGovernment: false,
          seatShare: 6,
          popularity: 6,
          stances: {
            ownership: 'private',
            libertiesTarget: 62,
            centralization: 'unitary',
            militaryPosture: 'interventionist',
          },
        },
      ],
      nextElectionDay: 365 * 2 + 230,
    },
    economy: {
      gdpBn: 19.2,
      annualGrowthPct: -3.5,
      inflationPct: 16.0,
      unemploymentPct: 2.1,
      treasuryBn: 0.9,
      debtBn: 0.4,
      inDefault: false,
      taxRatePct: 34,
      budgets: { servicesPct: 22, infraPct: 11, militaryPct: 3, subsidiesPct: 14 },
      energySupply: 68,
      goodsSupply: 58,
      infraScore: 56,
      infraGrade: gradeFromScore(56),
      populationM: 3.7,
      dataNote: 'Estimated 1990 republic baseline (Soviet accounting conversions vary).',
    },
    military: {
      power: 8,
      readiness: 35,
      nuclearDeterrent: false,
    },
    blocs: [],
  };
}

function createUssrPlayer(): CountrySimState {
  return {
    id: 'ussr_1990',
    name: 'Soviet Union',
    tier: 'player',
    politics: {
      constitution: 'soviet_one_party',
      axes: {
        ownership: 'state',
        civilLiberties: 46,
        centralization: 'federal',
        militaryPosture: 'defensive',
        electoralSystem: 'managed',
      },
      stability: 48,
      legitimacy: 50,
      unrest: 46,
      armyLoyalty: 72,
      politicalCapital: 50,
      factions: [
        {
          id: 'gorbachev_reformers',
          name: 'Perestroika Reformers',
          shortName: 'Reformers',
          inGovernment: true,
          seatShare: 48,
          popularity: 36,
          stances: {
            ownership: 'mixed',
            libertiesTarget: 62,
            centralization: 'confederal',
            militaryPosture: 'defensive',
          },
        },
        {
          id: 'cpsu_hardliners',
          name: 'CPSU Orthodox Hardliners',
          shortName: 'Hardliners',
          inGovernment: true,
          seatShare: 30,
          popularity: 24,
          stances: {
            ownership: 'state',
            libertiesTarget: 20,
            centralization: 'unitary',
            militaryPosture: 'interventionist',
          },
        },
        {
          id: 'democratic_russia',
          name: 'Democratic Federalists',
          shortName: 'Federalists',
          inGovernment: false,
          seatShare: 14,
          popularity: 26,
          stances: {
            ownership: 'private',
            libertiesTarget: 80,
            centralization: 'confederal',
            militaryPosture: 'pacifist',
          },
        },
        {
          id: 'sovereigntists',
          name: 'Republican National Fronts',
          shortName: 'Republics',
          inGovernment: false,
          seatShare: 8,
          popularity: 14,
          stances: {
            ownership: 'mixed',
            libertiesTarget: 72,
            centralization: 'decentralized',
            militaryPosture: 'defensive',
          },
        },
      ],
      nextElectionDay: 365 * 4,
    },
    economy: {
      gdpBn: 2660.0,
      annualGrowthPct: -2.4,
      inflationPct: 14.5,
      unemploymentPct: 2.0,
      treasuryBn: 45.0,
      debtBn: 62.0,
      inDefault: false,
      taxRatePct: 38,
      budgets: { servicesPct: 20, infraPct: 10, militaryPct: 18, subsidiesPct: 16 },
      energySupply: 92,
      goodsSupply: 46,
      infraScore: 54,
      infraGrade: gradeFromScore(54),
      populationM: 288.6,
      dataNote: 'Approximate 1990 Soviet macro estimate (official NMP vs GNP conversions vary).',
    },
    military: {
      power: 94,
      readiness: 76,
      nuclearDeterrent: true,
    },
    blocs: ['warsaw_pact', 'comecon'],
  };
}

function createInitialRepublics(): Record<string, SovietRepublicState> {
  const list: SovietRepublicState[] = [
    { id: 'lithuania_1990', name: 'Lithuania', status: 'breakaway_contested', unrest: 55, proIndependence: 86, populationM: 3.7, gdpSharePct: 1.4, isBaltic: true, blockadedByMoscow: false },
    { id: 'estonia_1991', name: 'Estonia', status: 'sovereignty_declared', unrest: 46, proIndependence: 78, populationM: 1.57, gdpSharePct: 0.7, isBaltic: true, blockadedByMoscow: false },
    { id: 'latvia_1991', name: 'Latvia', status: 'sovereignty_declared', unrest: 45, proIndependence: 74, populationM: 2.67, gdpSharePct: 1.1, isBaltic: true, blockadedByMoscow: false },
    { id: 'russia_1991', name: 'Russian SFSR', status: 'constituent', unrest: 36, proIndependence: 34, populationM: 147.4, gdpSharePct: 58.0, isBaltic: false, blockadedByMoscow: false },
    { id: 'ukraine_1991', name: 'Ukrainian SSR', status: 'constituent', unrest: 32, proIndependence: 42, populationM: 51.7, gdpSharePct: 16.5, isBaltic: false, blockadedByMoscow: false },
    { id: 'belarus_1991', name: 'Byelorussian SSR', status: 'constituent', unrest: 20, proIndependence: 24, populationM: 10.2, gdpSharePct: 4.1, isBaltic: false, blockadedByMoscow: false },
    { id: 'moldova_1991', name: 'Moldavian SSR', status: 'constituent', unrest: 42, proIndependence: 54, populationM: 4.34, gdpSharePct: 1.2, isBaltic: false, blockadedByMoscow: false },
    { id: 'georgia_1991', name: 'Georgian SSR', status: 'sovereignty_declared', unrest: 52, proIndependence: 76, populationM: 5.44, gdpSharePct: 1.6, isBaltic: false, blockadedByMoscow: false },
    { id: 'armenia_1991', name: 'Armenian SSR', status: 'constituent', unrest: 48, proIndependence: 64, populationM: 3.3, gdpSharePct: 0.9, isBaltic: false, blockadedByMoscow: false },
    { id: 'azerbaijan_1991', name: 'Azerbaijan SSR', status: 'constituent', unrest: 50, proIndependence: 52, populationM: 7.02, gdpSharePct: 1.7, isBaltic: false, blockadedByMoscow: false },
    { id: 'kazakhstan_1991', name: 'Kazakh SSR', status: 'constituent', unrest: 24, proIndependence: 26, populationM: 16.5, gdpSharePct: 4.3, isBaltic: false, blockadedByMoscow: false },
    { id: 'uzbekistan_1991', name: 'Uzbek SSR', status: 'constituent', unrest: 26, proIndependence: 28, populationM: 19.9, gdpSharePct: 3.3, isBaltic: false, blockadedByMoscow: false },
    { id: 'turkmenistan_1991', name: 'Turkmen SSR', status: 'constituent', unrest: 16, proIndependence: 18, populationM: 3.53, gdpSharePct: 0.7, isBaltic: false, blockadedByMoscow: false },
    { id: 'tajikistan_1991', name: 'Tajik SSR', status: 'constituent', unrest: 34, proIndependence: 24, populationM: 5.11, gdpSharePct: 0.8, isBaltic: false, blockadedByMoscow: false },
    { id: 'kyrgyzstan_1991', name: 'Kirghiz SSR', status: 'constituent', unrest: 22, proIndependence: 24, populationM: 4.29, gdpSharePct: 0.7, isBaltic: false, blockadedByMoscow: false },
  ];
  return Object.fromEntries(list.map((r) => [r.id, r]));
}

export function makeRelation(
  targetId: string,
  stance: number,
  overrides: Partial<BilateralRelation> = {}
): BilateralRelation {
  return {
    targetId,
    stance,
    recognizedPlayer: false,
    tradePact: false,
    energyDeal: false,
    sanctionsOnTarget: false,
    sanctionsFromTarget: false,
    blockadeOnTarget: false,
    blockadeFromTarget: false,
    securityGuarantee: false,
    alliance: false,
    atWar: false,
    warScore: 0,
    loanBalanceBn: 0,
    ...overrides,
  };
}

export const DORMANT_SUCCESSOR_IDS = new Set([
  'russia_1991',
  'ukraine_1991',
  'belarus_1991',
  'moldova_1991',
  'georgia_1991',
  'armenia_1991',
  'azerbaijan_1991',
  'kazakhstan_1991',
  'uzbekistan_1991',
  'turkmenistan_1991',
  'tajikistan_1991',
  'kyrgyzstan_1991',
  'estonia_1991',
  'latvia_1991',
]);

export function ensureRegistryCountries(
  state: GameState,
  entities: Array<{ id: string; common_name: string; selectable?: boolean }>
): GameState {
  const next = state;
  const isPlayerUssr = next.playerId === 'ussr_1990';
  for (const ent of entities) {
    if (ent.selectable === false) continue;
    if (ent.id === next.playerId) continue;
    if (DORMANT_SUCCESSOR_IDS.has(ent.id)) continue;
    if (!next.countries[ent.id]) {
      const b = BASELINE_1990_BY_ID[ent.id];
      next.countries[ent.id] = {
        ...makeDefaultTier1Country(ent.id, ent.common_name, {
          gdpBn: b?.gdpBn ?? 14,
          popM: b?.popM ?? 6.5,
          growth: b?.growth ?? 2.0,
          inflation: b?.inflation ?? 6.5,
          unemp: b?.unemp ?? 7.0,
          debtBn: b?.debtBn ?? 5,
          power: b?.power ?? 20,
          nuclear: b?.nuclear,
          liberties: b?.liberties ?? 55,
          ownership: b?.ownership ?? 'mixed',
          blocs: [],
          infraScore: b?.infraScore ?? 50,
        }),
        tier: 'tier2',
      };
      next.countries[ent.id].economy.dataNote = b?.note ?? '1990 baseline estimate for unreported/smaller state.';
    }
    if (!next.relations[ent.id]) {
      next.relations[ent.id] = makeRelation(ent.id, 5, {
        recognizedPlayer: isPlayerUssr,
      });
    }
  }
  return next;
}

export function createInitialGameState(
  playerId: PlayableCountryId,
  seed = 19900311,
  registryEntities: Array<{ id: string; common_name: string; selectable?: boolean }> = []
): GameState {
  const lithuania = createLithuaniaPlayer();
  const ussr = createUssrPlayer();
  if (playerId === 'lithuania_1990') {
    ussr.tier = 'tier1';
  } else {
    lithuania.tier = 'tier1';
  }

  const tier1: CountrySimState[] = [
    makeDefaultTier1Country('united_states_1990', 'United States', {
      gdpBn: 5963, popM: 249.6, growth: 1.9, inflation: 5.4, unemp: 5.6, debtBn: 3200,
      power: 98, nuclear: true, liberties: 88, ownership: 'private', blocs: ['nato'], infraScore: 84,
    }),
    makeDefaultTier1Country('west_germany_1990', 'West Germany', {
      gdpBn: 1598, popM: 63.2, growth: 5.3, inflation: 2.7, unemp: 6.2, debtBn: 640,
      power: 68, liberties: 90, ownership: 'mixed', blocs: ['nato', 'eu'], infraScore: 88,
    }),
    makeDefaultTier1Country('east_germany_1990', 'East Germany', {
      gdpBn: 155, popM: 16.1, growth: -6.0, inflation: 8.0, unemp: 3.0, debtBn: 28,
      power: 38, liberties: 58, ownership: 'state', blocs: ['warsaw_pact', 'comecon'], infraScore: 58,
    }),
    makeDefaultTier1Country('united_kingdom_1990', 'United Kingdom', {
      gdpBn: 1093, popM: 57.2, growth: 0.7, inflation: 7.0, unemp: 7.1, debtBn: 350,
      power: 76, nuclear: true, liberties: 86, ownership: 'private', blocs: ['nato', 'eu'], infraScore: 82,
    }),
    makeDefaultTier1Country('france_1990', 'France', {
      gdpBn: 1269, popM: 56.7, growth: 2.9, inflation: 3.4, unemp: 9.0, debtBn: 450,
      power: 78, nuclear: true, liberties: 88, ownership: 'mixed', blocs: ['nato', 'eu'], infraScore: 86,
    }),
    makeDefaultTier1Country('poland_1990', 'Poland', {
      gdpBn: 64.5, popM: 38.1, growth: -7.2, inflation: 90.0, unemp: 6.5, debtBn: 46,
      power: 46, liberties: 74, ownership: 'mixed', blocs: ['warsaw_pact', 'comecon'], infraScore: 52,
    }),
    makeDefaultTier1Country('czechoslovakia_1990', 'Czechoslovakia', {
      gdpBn: 48.0, popM: 15.6, growth: -2.0, inflation: 10.0, unemp: 1.5, debtBn: 8,
      power: 40, liberties: 78, ownership: 'state', blocs: ['warsaw_pact', 'comecon'], infraScore: 60,
    }),
    makeDefaultTier1Country('hungary_1990', 'Hungary', {
      gdpBn: 36.1, popM: 10.4, growth: -3.5, inflation: 28.0, unemp: 2.0, debtBn: 21,
      power: 32, liberties: 76, ownership: 'mixed', blocs: ['warsaw_pact', 'comecon'], infraScore: 58,
    }),
    makeDefaultTier1Country('sweden_1990', 'Sweden', {
      gdpBn: 258, popM: 8.56, growth: 1.0, inflation: 10.4, unemp: 1.8, debtBn: 110,
      power: 44, liberties: 94, ownership: 'mixed', blocs: [], infraScore: 90,
    }),
    makeDefaultTier1Country('finland_1990', 'Finland', {
      gdpBn: 141, popM: 4.99, growth: 0.1, inflation: 6.1, unemp: 3.2, debtBn: 24,
      power: 38, liberties: 92, ownership: 'mixed', blocs: [], infraScore: 88,
    }),
    makeDefaultTier1Country('iceland_1990', 'Iceland', {
      gdpBn: 6.4, popM: 0.25, growth: 1.2, inflation: 14.8, unemp: 1.8, debtBn: 2.5,
      power: 6, liberties: 95, ownership: 'mixed', blocs: ['nato'], infraScore: 84,
    }),
    makeDefaultTier1Country('china_1990', 'China', {
      gdpBn: 361, popM: 1135, growth: 3.9, inflation: 3.1, unemp: 2.5, debtBn: 55,
      power: 78, nuclear: true, liberties: 18, ownership: 'state', blocs: [], infraScore: 44,
    }),
    makeDefaultTier1Country('japan_1990', 'Japan', {
      gdpBn: 3132, popM: 123.5, growth: 4.9, inflation: 3.1, unemp: 2.1, debtBn: 1900,
      power: 64, liberties: 86, ownership: 'private', blocs: [], infraScore: 92,
    }),
    makeDefaultTier1Country('turkey_1990', 'Turkey', {
      gdpBn: 150.7, popM: 54.0, growth: 9.3, inflation: 60.0, unemp: 8.0, debtBn: 49,
      power: 62, liberties: 58, ownership: 'mixed', blocs: ['nato'], infraScore: 54,
    }),
    makeDefaultTier1Country('yugoslavia_1990', 'Yugoslavia', {
      gdpBn: 82.0, popM: 23.8, growth: -7.5, inflation: 120.0, unemp: 14.0, debtBn: 18,
      power: 52, liberties: 48, ownership: 'mixed', blocs: [], infraScore: 54,
    }),
  ];

  const countries: Record<string, CountrySimState> = {
    [lithuania.id]: lithuania,
    [ussr.id]: ussr,
  };
  for (const c of tier1) {
    countries[c.id] = c;
  }

  const relations: Record<string, BilateralRelation> = {};
  if (playerId === 'lithuania_1990') {
    relations['ussr_1990'] = makeRelation('ussr_1990', -55, {
      recognizedPlayer: false,
      energyDeal: true,
      tradePact: true,
    });
    relations['iceland_1990'] = makeRelation('iceland_1990', 62);
    relations['poland_1990'] = makeRelation('poland_1990', 48);
    relations['sweden_1990'] = makeRelation('sweden_1990', 45);
    relations['finland_1990'] = makeRelation('finland_1990', 38);
    relations['united_states_1990'] = makeRelation('united_states_1990', 42);
    relations['west_germany_1990'] = makeRelation('west_germany_1990', 36);
    relations['united_kingdom_1990'] = makeRelation('united_kingdom_1990', 32);
    relations['france_1990'] = makeRelation('france_1990', 30);
    relations['czechoslovakia_1990'] = makeRelation('czechoslovakia_1990', 44);
    relations['hungary_1990'] = makeRelation('hungary_1990', 40);
    relations['east_germany_1990'] = makeRelation('east_germany_1990', 10);
    relations['china_1990'] = makeRelation('china_1990', -10);
    relations['japan_1990'] = makeRelation('japan_1990', 22);
    relations['turkey_1990'] = makeRelation('turkey_1990', 15);
    relations['yugoslavia_1990'] = makeRelation('yugoslavia_1990', 12);
  } else {
    relations['lithuania_1990'] = makeRelation('lithuania_1990', -55, {
      recognizedPlayer: true,
      energyDeal: true,
      tradePact: true,
    });
    relations['united_states_1990'] = makeRelation('united_states_1990', 24, { recognizedPlayer: true });
    relations['west_germany_1990'] = makeRelation('west_germany_1990', 32, { recognizedPlayer: true, tradePact: true });
    relations['east_germany_1990'] = makeRelation('east_germany_1990', 45, { recognizedPlayer: true, tradePact: true, alliance: true });
    relations['united_kingdom_1990'] = makeRelation('united_kingdom_1990', 20, { recognizedPlayer: true });
    relations['france_1990'] = makeRelation('france_1990', 26, { recognizedPlayer: true });
    relations['poland_1990'] = makeRelation('poland_1990', 5, { recognizedPlayer: true, tradePact: true, alliance: true });
    relations['czechoslovakia_1990'] = makeRelation('czechoslovakia_1990', 10, { recognizedPlayer: true, tradePact: true, alliance: true });
    relations['hungary_1990'] = makeRelation('hungary_1990', 8, { recognizedPlayer: true, tradePact: true, alliance: true });
    relations['sweden_1990'] = makeRelation('sweden_1990', 12, { recognizedPlayer: true });
    relations['finland_1990'] = makeRelation('finland_1990', 38, { recognizedPlayer: true, tradePact: true, energyDeal: true });
    relations['iceland_1990'] = makeRelation('iceland_1990', -5, { recognizedPlayer: true });
    relations['china_1990'] = makeRelation('china_1990', 18, { recognizedPlayer: true });
    relations['japan_1990'] = makeRelation('japan_1990', 5, { recognizedPlayer: true });
    relations['turkey_1990'] = makeRelation('turkey_1990', 10, { recognizedPlayer: true });
    relations['yugoslavia_1990'] = makeRelation('yugoslavia_1990', 16, { recognizedPlayer: true, tradePact: true });
  }

  const blocMembers: Record<BlocId, string[]> = {
    nato: ['united_states_1990', 'west_germany_1990', 'united_kingdom_1990', 'france_1990', 'iceland_1990', 'turkey_1990'],
    eu: ['west_germany_1990', 'united_kingdom_1990', 'france_1990'],
    warsaw_pact: ['ussr_1990', 'poland_1990', 'east_germany_1990', 'czechoslovakia_1990', 'hungary_1990'],
    comecon: ['ussr_1990', 'poland_1990', 'east_germany_1990', 'czechoslovakia_1990', 'hungary_1990'],
    new_union: [],
  };

  const openingHeadline =
    playerId === 'lithuania_1990'
      ? {
          id: 'evt_start_1990_lt',
          title: 'Act of the Re-Establishment of the State of Lithuania',
          body: 'On 11 March 1990, the Supreme Council in Vilnius declared the restoration of Lithuanian independence. Moscow rejects the declaration, zero foreign states have yet extended formal recognition, and your energy grid remains tied to the USSR.',
        }
      : {
          id: 'evt_start_1990_ussr',
          title: 'Lithuania Declares Restoration of Independence',
          body: 'Vilnius has broken ranks on 11 March 1990. Consumer shortages are biting across the Union, Estonia and Latvia are watching closely, and the Congress of People’s Deputies faces an existential constitutional crisis.',
        };

  return ensureRegistryCountries(
    {
      version: 1,
      playerId,
      date: { ...START_DATE },
      dayCount: 0,
      speed: 0,
      endlessMode: false,
      arcCompleted: false,
      countries,
      republics: createInitialRepublics(),
      relations,
      blocMembers,
      triggeredEventIds: ['evt_1990_03_11_start'],
      notifications: [
        {
          id: openingHeadline.id,
          dayCount: 0,
          date: { ...START_DATE },
          title: openingHeadline.title,
          body: openingHeadline.body,
          category: 'political',
          severity: 'critical',
          affectedIds: ['lithuania_1990', 'ussr_1990'],
          requiresDecision: false,
          resolved: true,
        },
      ],
      historyLog: [
        {
          dayCount: 0,
          date: { ...START_DATE },
          category: 'political',
          summary: openingHeadline.title,
        },
      ],
      historySnapshots: [
        {
          dayCount: 0,
          date: { ...START_DATE },
          gdpBn: countries[playerId].economy.gdpBn,
          inflationPct: countries[playerId].economy.inflationPct,
          stability: countries[playerId].politics.stability,
          legitimacy: countries[playerId].politics.legitimacy,
          recognizedCount: Object.values(relations).filter((r) => r.recognizedPlayer).length,
          energySupply: countries[playerId].economy.energySupply,
          goodsSupply: countries[playerId].economy.goodsSupply,
        },
      ],
      rngState: seed,
    },
    registryEntities
  );
}
