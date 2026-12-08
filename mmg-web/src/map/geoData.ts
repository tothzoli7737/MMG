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
  capitals: GeoJSON.FeatureCollection;
  labels: LabelPointFeature[];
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

    const entitiesById: Record<string, EntityRecord> = {};
    for (const ent of registryJson.entities) {
      entitiesById[ent.id] = ent;
    }
    for (const ent of successorRegistryJson.entities) {
      if (SOVIET_REPUBLIC_IDS.has(ent.id)) {
        entitiesById[ent.id] = ent;
      }
    }

    const searchableEntities = Object.values(entitiesById)
      .filter((e) => e.selectable)
      .sort((a, b) => a.common_name.localeCompare(b.common_name));

    return {
      land,
      lakes,
      boundaries,
      unifiedGermanyFeature,
      overlays,
      sovietRepublics,
      capitals: capitalsJson,
      labels: labelsJson.features,
      entitiesById,
      searchableEntities,
    };
  })();

  return cachedPromise;
}
