import { feature, merge } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';

export interface EntityRecord {
  id: string;
  common_name: string;
  historical_name: string;
  official_name: string;
  aliases: string[];
  capital_id: string | null;
  parent_id: string | null;
  selectable: boolean;
  sovereignty: string;
  administration: string;
  autonomy: string;
  claims: Array<{ claimant_id: string; description: string }>;
  disputed: boolean;
  briefing: string;
  geometry_ids: string[];
  overlay_ids: string[];
  confidence_notes: string[];
  dormant?: boolean;
}

export interface LabelPointFeature {
  type: 'Feature';
  id: string;
  properties: {
    id: string;
    entity_id: string;
    text: string;
    priority: number;
    min_zoom: number;
    method: string;
    verified: boolean;
  };
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface LoadedGeographyBundle {
  land: GeoJSON.FeatureCollection;
  lakes: GeoJSON.FeatureCollection;
  boundaries: GeoJSON.FeatureCollection;
  unifiedGermanyFeature: GeoJSON.Feature | null;
  overlays: GeoJSON.FeatureCollection;
  sovietRepublics: GeoJSON.FeatureCollection;
  worldSuccessors: GeoJSON.FeatureCollection;
  capitals: GeoJSON.FeatureCollection;
  labels: LabelPointFeature[];
  republicLabels: LabelPointFeature[];
  worldSuccessorLabels: LabelPointFeature[];
  entitiesById: Record<string, EntityRecord>;
  searchableEntities: EntityRecord[];
}

export const SOVIET_REPUBLIC_IDS = new Set([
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

export const WORLD_SUCCESSOR_IDS = new Set([
  'slovenia_1991',
  'croatia_1991',
  'macedonia_1991',
  'bosnia_1992',
  'fr_yugoslavia_1992',
  'czech_republic_1993',
  'slovakia_1993',
]);

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

function unpackTopo(
  topo: Topology,
  objectKey: string
): GeoJSON.FeatureCollection {
  const obj = topo.objects[objectKey] as GeometryCollection;
  return feature(topo, obj) as unknown as GeoJSON.FeatureCollection;
}

let cachedPromise: Promise<LoadedGeographyBundle> | null = null;

export function loadGeographyBundle(): Promise<LoadedGeographyBundle> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const [
      landTopo,
      lakesTopo,
      boundariesTopo,
      overlaysTopo,
      successorsTopo,
      registryJson,
      successorRegistryJson,
      labelsJson,
      capitalsJson,
    ] = await Promise.all([
      fetchJson<Topology>('/data/geography/land.topo.json'),
      fetchJson<Topology>('/data/geography/lakes.topo.json'),
      fetchJson<Topology>('/data/geography/boundaries-1990.topo.json'),
      fetchJson<Topology>('/data/geography/overlays-1990.topo.json'),
      fetchJson<Topology>('/data/geography/successors.topo.json'),
      fetchJson<{ entities: EntityRecord[] }>('/data/geography/entity-registry-1990-03-11.json'),
      fetchJson<{ entities: EntityRecord[] }>('/data/geography/successor-entities.json'),
      fetchJson<{ features: LabelPointFeature[] }>('/data/geography/entity-label-points.geojson'),
      fetchJson<GeoJSON.FeatureCollection>('/data/geography/capital-points.geojson'),
    ]);

    const land = unpackTopo(landTopo, 'land');
    const lakes = unpackTopo(lakesTopo, 'lakes');
    const boundaries = unpackTopo(boundariesTopo, 'boundaries');
    const overlays = unpackTopo(overlaysTopo, 'overlays');
    const allSuccessors = unpackTopo(successorsTopo, 'successors');

    // Pre-merge West + East Germany polygons using TopoJSON topology so reunification erases the internal border
    const boundariesObj = boundariesTopo.objects['boundaries'] as GeometryCollection;
    const germanyGeoms = boundariesObj.geometries.filter((g) => {
      const eid = (g.properties as Record<string, unknown> | undefined)?.entity_id;
      return eid === 'west_germany_1990' || eid === 'east_germany_1990';
    });
    const unifiedGermanyFeature: GeoJSON.Feature | null =
      germanyGeoms.length === 2
        ? {
            type: 'Feature',
            id: 'west_germany_1990',
            properties: {
              id: 'geom:unified_germany_1990',
              entity_id: 'west_germany_1990',
              approximate: false,
            },
            geometry: merge(boundariesTopo, germanyGeoms as never) as unknown as GeoJSON.Geometry,
          }
        : null;

    const sovietRepublics: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: allSuccessors.features.filter((f) => {
        const eid = (f.properties as Record<string, unknown> | null)?.entity_id;
        return typeof eid === 'string' && SOVIET_REPUBLIC_IDS.has(eid);
      }),
    };

    const worldSuccessors: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: allSuccessors.features.filter((f) => {
        const eid = (f.properties as Record<string, unknown> | null)?.entity_id;
        return typeof eid === 'string' && WORLD_SUCCESSOR_IDS.has(eid);
      }),
    };

    const entitiesById: Record<string, EntityRecord> = {};
    for (const ent of registryJson.entities) {
      entitiesById[ent.id] = ent;
    }
    for (const ent of successorRegistryJson.entities) {
      if (SOVIET_REPUBLIC_IDS.has(ent.id) || WORLD_SUCCESSOR_IDS.has(ent.id)) {
        entitiesById[ent.id] = ent;
      }
    }

    const searchableEntities = Object.values(entitiesById)
      .filter((e) => e.selectable)
      .sort((a, b) => a.common_name.localeCompare(b.common_name));

    const REP_LABEL_COORDS: Record<string, { text: string; coords: [number, number]; minZoom: number; prio: number }> = {
      russia_1991: { text: 'Russia', coords: [60, 61], minZoom: 1.5, prio: 1 },
      ukraine_1991: { text: 'Ukraine', coords: [31.5, 49.0], minZoom: 2.8, prio: 1 },
      belarus_1991: { text: 'Belarus', coords: [28.0, 53.7], minZoom: 3.4, prio: 2 },
      moldova_1991: { text: 'Moldova', coords: [28.5, 47.2], minZoom: 4.4, prio: 2 },
      estonia_1991: { text: 'Estonia', coords: [25.5, 58.7], minZoom: 3.6, prio: 2 },
      latvia_1991: { text: 'Latvia', coords: [24.9, 56.9], minZoom: 3.6, prio: 2 },
      georgia_1991: { text: 'Georgia', coords: [43.5, 42.1], minZoom: 4.0, prio: 2 },
      armenia_1991: { text: 'Armenia', coords: [44.8, 40.3], minZoom: 4.5, prio: 2 },
      azerbaijan_1991: { text: 'Azerbaijan', coords: [47.8, 40.3], minZoom: 4.2, prio: 2 },
      kazakhstan_1991: { text: 'Kazakhstan', coords: [67.0, 48.5], minZoom: 2.4, prio: 1 },
      uzbekistan_1991: { text: 'Uzbekistan', coords: [64.5, 41.5], minZoom: 3.4, prio: 2 },
      turkmenistan_1991: { text: 'Turkmenistan', coords: [59.0, 39.2], minZoom: 3.6, prio: 2 },
      tajikistan_1991: { text: 'Tajikistan', coords: [71.0, 38.8], minZoom: 4.2, prio: 2 },
      kyrgyzstan_1991: { text: 'Kyrgyzstan', coords: [74.5, 41.4], minZoom: 4.0, prio: 2 },
    };

    const republicLabels: LabelPointFeature[] = Object.entries(REP_LABEL_COORDS).map(([eid, info]) => ({
      type: 'Feature',
      id: `label:${eid}`,
      properties: {
        id: `label:${eid}`,
        entity_id: eid,
        text: info.text,
        priority: info.prio,
        min_zoom: info.minZoom,
        method: 'republic-anchor',
        verified: true,
      },
      geometry: { type: 'Point', coordinates: info.coords },
    }));

    const WORLD_SUCC_COORDS: Record<string, { text: string; coords: [number, number]; minZoom: number }> = {
      slovenia_1991: { text: 'Slovenia', coords: [14.8, 46.1], minZoom: 4.5 },
      croatia_1991: { text: 'Croatia', coords: [16.2, 45.2], minZoom: 4.2 },
      bosnia_1992: { text: 'Bosnia', coords: [17.7, 44.0], minZoom: 4.2 },
      macedonia_1991: { text: 'N. Macedonia', coords: [21.7, 41.6], minZoom: 4.6 },
      fr_yugoslavia_1992: { text: 'FR Yugoslavia', coords: [20.5, 43.8], minZoom: 3.8 },
      czech_republic_1993: { text: 'Czechia', coords: [15.5, 49.8], minZoom: 3.8 },
      slovakia_1993: { text: 'Slovakia', coords: [19.5, 48.7], minZoom: 4.0 },
    };

    const worldSuccessorLabels: LabelPointFeature[] = Object.entries(WORLD_SUCC_COORDS).map(([eid, info]) => ({
      type: 'Feature',
      id: `label:${eid}`,
      properties: {
        id: `label:${eid}`,
        entity_id: eid,
        text: info.text,
        priority: 2,
        min_zoom: info.minZoom,
        method: 'successor-anchor',
        verified: true,
      },
      geometry: { type: 'Point', coordinates: info.coords },
    }));

    return {
      land,
      lakes,
      boundaries,
      unifiedGermanyFeature,
      overlays,
      sovietRepublics,
      worldSuccessors,
      capitals: capitalsJson,
      labels: labelsJson.features,
      republicLabels,
      worldSuccessorLabels,
      entitiesById,
      searchableEntities,
    };
  })();

  return cachedPromise;
}
