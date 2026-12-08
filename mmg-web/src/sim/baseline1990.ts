import type { OwnershipModel } from './types';

export interface CountryBaseline1990 {
  gdpBn: number;
  popM: number;
  growth: number;
  inflation: number;
  unemp: number;
  debtBn: number;
  power: number;
  nuclear?: boolean;
  liberties: number;
  ownership: OwnershipModel;
  infraScore: number;
  note: string;
}

/**
 * 1990 historical baseline estimates (World Bank / UN / Maddison-era approximations)
 * for major and regional nations outside the initial Tier-1 set.
 */
export const BASELINE_1990_BY_ID: Record<string, CountryBaseline1990> = {
  italy_1990: { gdpBn: 1177, popM: 56.7, growth: 2.0, inflation: 6.5, unemp: 11.4, debtBn: 1120, power: 62, liberties: 86, ownership: 'mixed', infraScore: 82, note: '1990 World Bank / OECD baseline.' },
  canada_1990: { gdpBn: 594, popM: 27.7, growth: 0.2, inflation: 4.8, unemp: 8.1, debtBn: 430, power: 54, liberties: 92, ownership: 'private', infraScore: 86, note: '1990 World Bank / OECD baseline.' },
  spain_1990: { gdpBn: 535, popM: 38.9, growth: 3.8, inflation: 6.7, unemp: 16.2, debtBn: 230, power: 50, liberties: 84, ownership: 'mixed', infraScore: 78, note: '1990 World Bank / OECD baseline.' },
  brazil_1990: { gdpBn: 462, popM: 149.6, growth: -4.3, inflation: 2947, unemp: 4.3, debtBn: 120, power: 52, liberties: 68, ownership: 'mixed', infraScore: 54, note: '1990 World Bank baseline (hyperinflation era).' },
  india_1990: { gdpBn: 321, popM: 873.3, growth: 5.5, inflation: 9.0, unemp: 5.6, debtBn: 84, power: 72, nuclear: true, liberties: 68, ownership: 'mixed', infraScore: 42, note: '1990 World Bank baseline.' },
  australia_1990: { gdpBn: 311, popM: 17.1, growth: 3.5, inflation: 7.3, unemp: 6.9, debtBn: 75, power: 48, liberties: 92, ownership: 'private', infraScore: 86, note: '1990 World Bank / OECD baseline.' },
  netherlands_1990: { gdpBn: 314, popM: 15.0, growth: 4.2, inflation: 2.5, unemp: 6.0, debtBn: 235, power: 44, liberties: 92, ownership: 'mixed', infraScore: 88, note: '1990 World Bank / OECD baseline.' },
  switzerland_1990: { gdpBn: 258, popM: 6.7, growth: 3.7, inflation: 5.4, unemp: 0.5, debtBn: 85, power: 36, liberties: 94, ownership: 'private', infraScore: 92, note: '1990 World Bank / OECD baseline.' },
  mexico_1990: { gdpBn: 262, popM: 83.9, growth: 5.2, inflation: 26.7, unemp: 2.8, debtBn: 104, power: 42, liberties: 52, ownership: 'mixed', infraScore: 56, note: '1990 World Bank baseline.' },
  south_korea_1990: { gdpBn: 279, popM: 42.9, growth: 9.8, inflation: 8.6, unemp: 2.4, debtBn: 35, power: 58, liberties: 66, ownership: 'private', infraScore: 76, note: '1990 World Bank baseline.' },
  belgium_1990: { gdpBn: 206, popM: 10.0, growth: 3.1, inflation: 3.4, unemp: 8.7, debtBn: 255, power: 38, liberties: 90, ownership: 'mixed', infraScore: 84, note: '1990 World Bank / OECD baseline.' },
  austria_1990: { gdpBn: 166, popM: 7.7, growth: 4.3, inflation: 3.3, unemp: 3.2, debtBn: 95, power: 32, liberties: 90, ownership: 'mixed', infraScore: 86, note: '1990 World Bank / OECD baseline.' },
  argentina_1990: { gdpBn: 141, popM: 32.6, growth: -2.4, inflation: 2314, unemp: 7.5, debtBn: 62, power: 40, liberties: 70, ownership: 'mixed', infraScore: 58, note: '1990 World Bank baseline.' },
  denmark_1990: { gdpBn: 138, popM: 5.1, growth: 1.5, inflation: 2.6, unemp: 8.3, debtBn: 85, power: 34, liberties: 94, ownership: 'mixed', infraScore: 88, note: '1990 World Bank / OECD baseline.' },
  iran_1990: { gdpBn: 124, popM: 56.4, growth: 13.7, inflation: 7.6, unemp: 11.0, debtBn: 12, power: 58, liberties: 24, ownership: 'state', infraScore: 50, note: '1990 World Bank estimate.' },
  saudi_arabia_1990: { gdpBn: 117, popM: 16.3, growth: 15.2, inflation: 2.1, unemp: 5.0, debtBn: 35, power: 54, liberties: 16, ownership: 'state', infraScore: 68, note: '1990 World Bank baseline.' },
  norway_1990: { gdpBn: 119, popM: 4.2, growth: 1.9, inflation: 4.1, unemp: 5.2, debtBn: 40, power: 42, liberties: 94, ownership: 'mixed', infraScore: 90, note: '1990 World Bank / OECD baseline.' },
  indonesia_1990: { gdpBn: 106, popM: 181.4, growth: 7.2, inflation: 7.8, unemp: 2.5, debtBn: 70, power: 48, liberties: 28, ownership: 'mixed', infraScore: 44, note: '1990 World Bank baseline.' },
  south_africa_1990: { gdpBn: 115, popM: 36.8, growth: -0.3, inflation: 14.3, unemp: 18.0, debtBn: 22, power: 54, nuclear: true, liberties: 34, ownership: 'private', infraScore: 62, note: '1990 World Bank baseline (Apartheid transition).' },
  greece_1990: { gdpBn: 98, popM: 10.2, growth: 0.0, inflation: 20.4, unemp: 7.0, debtBn: 78, power: 46, liberties: 80, ownership: 'mixed', infraScore: 70, note: '1990 World Bank baseline.' },
  thailand_1990: { gdpBn: 85, popM: 56.6, growth: 11.2, inflation: 5.9, unemp: 2.2, debtBn: 28, power: 42, liberties: 54, ownership: 'private', infraScore: 52, note: '1990 World Bank baseline.' },
  portugal_1990: { gdpBn: 79, popM: 9.9, growth: 7.9, inflation: 13.4, unemp: 4.7, debtBn: 46, power: 32, liberties: 84, ownership: 'mixed', infraScore: 72, note: '1990 World Bank baseline.' },
  israel_1990: { gdpBn: 58, popM: 4.7, growth: 6.6, inflation: 17.2, unemp: 9.6, debtBn: 52, power: 68, nuclear: true, liberties: 74, ownership: 'mixed', infraScore: 78, note: '1990 World Bank baseline.' },
  nigeria_1990: { gdpBn: 54, popM: 95.3, growth: 11.8, inflation: 7.4, unemp: 4.5, debtBn: 33, power: 40, liberties: 28, ownership: 'mixed', infraScore: 34, note: '1990 World Bank baseline.' },
  taiwan_1990: { gdpBn: 165, popM: 20.3, growth: 5.5, inflation: 4.1, unemp: 1.7, debtBn: 15, power: 54, liberties: 64, ownership: 'private', infraScore: 78, note: '1990 Taiwan macroeconomic estimate.' },
  venezuela_1990: { gdpBn: 48, popM: 19.7, growth: 6.5, inflation: 40.7, unemp: 10.4, debtBn: 33, power: 34, liberties: 66, ownership: 'mixed', infraScore: 54, note: '1990 World Bank baseline.' },
  iraq_1990: { gdpBn: 49, popM: 17.5, growth: -5.0, inflation: 45.0, unemp: 12.0, debtBn: 80, power: 64, liberties: 10, ownership: 'state', infraScore: 46, note: '1990 pre-Gulf War estimate.' },
  ireland_1990: { gdpBn: 49, popM: 3.5, growth: 7.7, inflation: 3.3, unemp: 13.4, debtBn: 45, power: 20, liberties: 88, ownership: 'private', infraScore: 76, note: '1990 World Bank baseline.' },
  philippines_1990: { gdpBn: 44, popM: 61.9, growth: 3.0, inflation: 12.7, unemp: 8.1, debtBn: 30, power: 34, liberties: 64, ownership: 'private', infraScore: 44, note: '1990 World Bank baseline.' },
  malaysia_1990: { gdpBn: 44, popM: 18.2, growth: 9.0, inflation: 2.6, unemp: 5.1, debtBn: 15, power: 36, liberties: 48, ownership: 'mixed', infraScore: 60, note: '1990 World Bank baseline.' },
  egypt_1990: { gdpBn: 43, popM: 56.1, growth: 5.7, inflation: 16.8, unemp: 8.6, debtBn: 33, power: 52, liberties: 36, ownership: 'mixed', infraScore: 48, note: '1990 World Bank baseline.' },
  pakistan_1990: { gdpBn: 40, popM: 107.7, growth: 4.5, inflation: 9.1, unemp: 3.1, debtBn: 21, power: 54, liberties: 46, ownership: 'mixed', infraScore: 38, note: '1990 World Bank baseline.' },
  colombia_1990: { gdpBn: 40, popM: 33.1, growth: 4.3, inflation: 29.1, unemp: 10.2, debtBn: 17, power: 36, liberties: 62, ownership: 'private', infraScore: 48, note: '1990 World Bank baseline.' },
  romania_1990: { gdpBn: 38, popM: 23.2, growth: -5.6, inflation: 5.1, unemp: 3.0, debtBn: 1, power: 40, liberties: 50, ownership: 'state', infraScore: 48, note: '1990 World Bank baseline.' },
  singapore_1990: { gdpBn: 36, popM: 3.0, growth: 9.8, inflation: 3.5, unemp: 1.8, debtBn: 24, power: 38, liberties: 52, ownership: 'private', infraScore: 90, note: '1990 World Bank baseline.' },
  new_zealand_1990: { gdpBn: 45, popM: 3.4, growth: 0.0, inflation: 6.1, unemp: 7.8, debtBn: 28, power: 26, liberties: 94, ownership: 'private', infraScore: 84, note: '1990 World Bank baseline.' },
  chile_1990: { gdpBn: 33, popM: 13.2, growth: 3.7, inflation: 26.0, unemp: 7.8, debtBn: 19, power: 36, liberties: 70, ownership: 'private', infraScore: 60, note: '1990 World Bank baseline.' },
  bangladesh_1990: { gdpBn: 31, popM: 103.2, growth: 5.6, inflation: 6.1, unemp: 2.2, debtBn: 12, power: 28, liberties: 42, ownership: 'mixed', infraScore: 30, note: '1990 World Bank baseline.' },
  cuba_1990: { gdpBn: 28, popM: 10.6, growth: -2.9, inflation: 5.0, unemp: 4.0, debtBn: 11, power: 34, liberties: 14, ownership: 'state', infraScore: 52, note: '1990 estimate.' },
  peru_1990: { gdpBn: 26, popM: 21.8, growth: -5.0, inflation: 7481, unemp: 8.3, debtBn: 20, power: 30, liberties: 54, ownership: 'mixed', infraScore: 42, note: '1990 World Bank baseline.' },
  bulgaria_1990: { gdpBn: 21, popM: 8.7, growth: -9.1, inflation: 23.8, unemp: 1.7, debtBn: 11, power: 34, liberties: 58, ownership: 'state', infraScore: 50, note: '1990 World Bank baseline.' },
  morocco_1990: { gdpBn: 30, popM: 24.8, growth: 5.5, inflation: 6.9, unemp: 15.8, debtBn: 25, power: 34, liberties: 38, ownership: 'mixed', infraScore: 44, note: '1990 World Bank baseline.' },
  algeria_1990: { gdpBn: 62, popM: 25.8, growth: 0.8, inflation: 16.7, unemp: 19.8, debtBn: 28, power: 40, liberties: 38, ownership: 'state', infraScore: 48, note: '1990 World Bank baseline.' },
  north_korea_1990: { gdpBn: 22, popM: 20.2, growth: -3.7, inflation: 4.0, unemp: 3.0, debtBn: 6, power: 58, liberties: 5, ownership: 'state', infraScore: 36, note: '1990 estimate.' },
  vietnam_1990: { gdpBn: 6.5, popM: 66.0, growth: 5.1, inflation: 67.0, unemp: 6.0, debtBn: 23, power: 48, liberties: 16, ownership: 'state', infraScore: 32, note: '1990 World Bank baseline.' },
};
