import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import type { GameState } from '../sim/types';
import type { LoadedGeographyBundle } from './geoData';

export type MapMode = 'political' | 'diplomatic';

interface AtlasMapProps {
  geo: LoadedGeographyBundle;
  gameState: GameState;
  mapMode: MapMode;
  selectedEntityId: string | null;
  flyToTarget: { lng: number; lat: number; zoom?: number; nonce: number } | null;
  onSelectEntity: (entityId: string) => void;
}

const ATLAS_PALETTE = [
  '#ded6c4',
  '#d2decb',
  '#d3dbe3',
  '#e4d8c8',
  '#d9d3df',
  '#cfe0da',
  '#e2dcc3',
  '#d5d8c8',
];

function hashColor(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return ATLAS_PALETTE[Math.abs(h) % ATLAS_PALETTE.length];
}

function buildCountryColorExpression(
  gameState: GameState,
  mapMode: MapMode,
  geo: LoadedGeographyBundle
): maplibregl.ExpressionSpecification {
  const pairs: (string | maplibregl.ExpressionSpecification)[] = [];

  for (const ent of geo.searchableEntities) {
    if (ent.id === 'lithuania_1990') continue;

    let color = hashColor(ent.id);
    if (mapMode === 'political') {
      if (ent.id === gameState.playerId) {
        color = ent.id === 'ussr_1990' ? '#d49a89' : '#8ab8a8';
      } else if (ent.id === 'ussr_1990') {
        color = '#d9b5a6';
      } else if (ent.id === 'east_germany_1990' && !gameState.countries['east_germany_1990']) {
        // Unified Germany uses West Germany color after Oct 1990
        color = hashColor('west_germany_1990');
      }
    } else {
      // Diplomatic mode
      if (ent.id === gameState.playerId) {
        color = '#3b82f6';
      } else {
        const rel = gameState.relations[ent.id];
        if (!rel) {
          color = '#cbd5e1';
        } else if (rel.atWar || rel.blockadeFromTarget || rel.sanctionsFromTarget) {
          color = '#ef4444';
        } else if (rel.recognizedPlayer && rel.tradePact) {
          color = '#22c55e';
        } else if (rel.recognizedPlayer || rel.stance >= 40) {
          color = '#86efac';
        } else if (rel.stance >= 10) {
          color = '#bae6fd';
        } else if (rel.stance <= -25) {
          color = '#fca5a5';
        } else {
          color = '#e2e8f0';
        }
      }
    }
    pairs.push(ent.id, color);
  }

  return ['match', ['get', 'entity_id'], ...pairs, '#dcd6c8'] as unknown as maplibregl.ExpressionSpecification;
}

function buildRepublicColorExpression(
  gameState: GameState,
  mapMode: MapMode
): maplibregl.ExpressionSpecification {
  const pairs: string[] = [];
  for (const rep of Object.values(gameState.republics)) {
    if (rep.id === 'lithuania_1990') continue;
    let color = 'rgba(217, 181, 166, 0.15)';
    if (mapMode === 'political') {
      if (rep.status === 'independent') {
        color = hashColor(rep.id);
      } else if (rep.blockadedByMoscow) {
        color = 'rgba(239, 68, 68, 0.45)';
      } else if (rep.status === 'sovereignty_declared' || rep.status === 'breakaway_contested') {
        color = 'rgba(245, 158, 11, 0.32)';
      } else if (rep.status === 'confederated') {
        color = 'rgba(20, 184, 166, 0.25)';
      }
    } else {
      if (rep.status === 'independent') {
        color = '#22c55e';
      } else if (rep.blockadedByMoscow || rep.unrest >= 65) {
        color = '#ef4444';
      } else if (rep.proIndependence >= 55) {
        color = '#f59e0b';
      } else {
        color = '#94a3b8';
      }
    }
    pairs.push(rep.id, color);
  }
  return ['match', ['get', 'entity_id'], ...pairs, 'rgba(0,0,0,0)'] as unknown as maplibregl.ExpressionSpecification;
}

export function AtlasMap({
  geo,
  gameState,
  mapMode,
  selectedEntityId,
  flyToTarget,
  onSelectEntity,
}: AtlasMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [zoom, setZoom] = useState(3.2);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const onSelectRef = useRef(onSelectEntity);
  onSelectRef.current = onSelectEntity;

  const isGermanyUnified = !gameState.countries['east_germany_1990'];
  const isUssrDissolved = gameState.triggeredEventIds.includes('evt_ussr_dissolved');
  const isYugoslaviaDissolved = !gameState.countries['yugoslavia_1990'];
  const isCzechoslovakiaDissolved = !gameState.countries['czechoslovakia_1990'];
  const independentRepIdsKey = Object.values(gameState.republics)
    .filter((r) => r.status === 'independent' && r.id !== 'lithuania_1990')
    .map((r) => r.id)
    .sort()
    .join(',');
  const activeWorldSuccessorIds = useMemo(() => {
    return [
      'slovenia_1991',
      'croatia_1991',
      'macedonia_1991',
      'bosnia_1992',
      'fr_yugoslavia_1992',
      'czech_republic_1993',
      'slovakia_1993',
    ].filter((id) => Boolean(gameState.countries[id]));
  }, [isYugoslaviaDissolved, isCzechoslovakiaDissolved, gameState.countries]);

  const visibleLabels = useMemo(() => {
    const indepSet = new Set(independentRepIdsKey ? independentRepIdsKey.split(',') : []);
    const activeWorldSet = new Set(activeWorldSuccessorIds);
    const baseLabels = geo.labels.filter((l) => {
      const eid = l.properties.entity_id;
      if (eid === 'east_germany_1990' && isGermanyUnified) return false;
      if (eid === 'ussr_1990' && isUssrDissolved) return false;
      if (eid === 'yugoslavia_1990' && isYugoslaviaDissolved) return false;
      if (eid === 'czechoslovakia_1990' && isCzechoslovakiaDissolved) return false;
      return true;
    });
    const activeRepLabels = geo.republicLabels.filter((l) => indepSet.has(l.properties.entity_id));
    const activeWorldLabels = geo.worldSuccessorLabels.filter((l) => activeWorldSet.has(l.properties.entity_id));
    const combined = [...baseLabels, ...activeRepLabels, ...activeWorldLabels];

    return combined.filter((l) => {
      if (zoom < 2.6) return l.properties.priority === 1 && l.properties.min_zoom <= 2.5;
      if (zoom < 4.2) return l.properties.min_zoom <= 4.0;
      return l.properties.min_zoom <= zoom + 0.5;
    });
  }, [
    geo.labels,
    geo.republicLabels,
    geo.worldSuccessorLabels,
    zoom,
    isGermanyUnified,
    isUssrDissolved,
    isYugoslaviaDissolved,
    isCzechoslovakiaDissolved,
    independentRepIdsKey,
    activeWorldSuccessorIds,
  ]);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [
          {
            id: 'ocean-bg',
            type: 'background',
            paint: { 'background-color': '#bfd4e0' },
          },
        ],
      },
      center: [28, 53], // Focused naturally on Lithuania / Eastern Europe / USSR
      zoom: 3.4,
      minZoom: 1.4,
      maxZoom: 8.5,
      renderWorldCopies: true,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: 'CShapes 2.0 (CC BY-NC-SA 4.0) · Natural Earth (PD) · GeoNames (CC BY 4.0)',
      }),
      'bottom-left'
    );

    map.on('load', () => {
      map.addSource('land', { type: 'geojson', data: geo.land });
      map.addSource('lakes', { type: 'geojson', data: geo.lakes });
      map.addSource('countries', { type: 'geojson', data: geo.boundaries, promoteId: 'entity_id' });
      map.addSource('republics', { type: 'geojson', data: geo.sovietRepublics, promoteId: 'entity_id' });
      map.addSource('world-successors', { type: 'geojson', data: geo.worldSuccessors, promoteId: 'entity_id' });
      map.addSource('overlays', { type: 'geojson', data: geo.overlays, promoteId: 'entity_id' });
      map.addSource('capitals', { type: 'geojson', data: geo.capitals });

      map.addLayer({
        id: 'land-fill',
        type: 'fill',
        source: 'land',
        paint: { 'fill-color': '#e9e2d2' },
      });

      map.addLayer({
        id: 'countries-fill',
        type: 'fill',
        source: 'countries',
        paint: {
          'fill-color': '#dcd6c8',
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'hover'], false],
            0.95,
            0.88,
          ],
        },
      });

      map.addLayer({
        id: 'countries-border',
        type: 'line',
        source: 'countries',
        paint: {
          'line-color': '#64748b',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.7, 6, 1.6],
        },
      });

      map.addLayer({
        id: 'republics-fill',
        type: 'fill',
        source: 'republics',
        paint: {
          'fill-color': 'rgba(217, 181, 166, 0.15)',
          'fill-opacity': 0.85,
        },
      });

      map.addLayer({
        id: 'republics-border',
        type: 'line',
        source: 'republics',
        paint: {
          'line-color': '#78716c',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.5, 5, 1.2],
          'line-dasharray': [3, 2],
        },
      });

      map.addLayer({
        id: 'republics-sovereign-border',
        type: 'line',
        source: 'republics',
        filter: ['in', ['get', 'entity_id'], ['literal', []]],
        paint: {
          'line-color': '#334155',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.9, 6, 1.8],
        },
      });

      map.addLayer({
        id: 'world-successors-fill',
        type: 'fill',
        source: 'world-successors',
        filter: ['in', ['get', 'entity_id'], ['literal', []]],
        paint: {
          'fill-color': '#dcd6c8',
          'fill-opacity': 0.9,
        },
      });

      map.addLayer({
        id: 'world-successors-border',
        type: 'line',
        source: 'world-successors',
        filter: ['in', ['get', 'entity_id'], ['literal', []]],
        paint: {
          'line-color': '#475569',
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.7, 6, 1.6],
        },
      });

      map.addLayer({
        id: 'lakes-fill',
        type: 'fill',
        source: 'lakes',
        paint: {
          'fill-color': '#bfd4e0',
          'fill-outline-color': '#94b3c4',
        },
      });

      map.addLayer({
        id: 'overlays-fill',
        type: 'fill',
        source: 'overlays',
        paint: {
          'fill-color': [
            'match',
            ['get', 'entity_id'],
            'lithuania_1990',
            '#eab308',
            '#cbd5e1',
          ],
          'fill-opacity': 0.72,
        },
      });

      map.addLayer({
        id: 'overlays-border',
        type: 'line',
        source: 'overlays',
        paint: {
          'line-color': [
            'match',
            ['get', 'entity_id'],
            'lithuania_1990',
            '#92400e',
            '#64748b',
          ],
          'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.7, 6, 1.6],
        },
      });

      map.addLayer({
        id: 'selected-country-outline',
        type: 'line',
        source: 'countries',
        filter: ['==', ['get', 'entity_id'], ''],
        paint: { 'line-color': '#f59e0b', 'line-width': 2.6 },
      });

      map.addLayer({
        id: 'selected-republic-outline',
        type: 'line',
        source: 'republics',
        filter: ['==', ['get', 'entity_id'], ''],
        paint: { 'line-color': '#f59e0b', 'line-width': 2.6 },
      });

      map.addLayer({
        id: 'capitals-circle',
        type: 'circle',
        source: 'capitals',
        minzoom: 3.0,
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 2.2, 7, 4.5],
          'circle-color': '#1e293b',
          'circle-stroke-color': '#f8fafc',
          'circle-stroke-width': 1,
        },
      });

      // Click priority: overlays (e.g. Lithuania) -> Soviet republics -> sovereign countries
      const pickLayerEntity = (point: maplibregl.Point): string | null => {
        const overlayHits = map.queryRenderedFeatures(point, { layers: ['overlays-fill'] });
        if (overlayHits.length > 0) {
          return String(overlayHits[0].properties?.entity_id ?? '');
        }
        const repHits = map.queryRenderedFeatures(point, { layers: ['republics-fill'] });
        if (repHits.length > 0) {
          const repEid = String(repHits[0].properties?.entity_id ?? '');
          const repState = gameStateRef.current.republics[repEid];
          if (repState?.status === 'independent' || map.getZoom() >= 2.2) {
            return repEid;
          }
        }
        const worldSuccHits = map.queryRenderedFeatures(point, { layers: ['world-successors-fill'] });
        if (worldSuccHits.length > 0) {
          return String(worldSuccHits[0].properties?.entity_id ?? '');
        }
        const countryHits = map.queryRenderedFeatures(point, { layers: ['countries-fill'] });
        if (countryHits.length > 0) {
          return String(countryHits[0].properties?.entity_id ?? '');
        }
        return null;
      };

      let hoveredCountryId: string | null = null;
      map.on('mousemove', (e) => {
        const eid = pickLayerEntity(e.point);
        map.getCanvas().style.cursor = eid ? 'pointer' : '';
        if (eid && geo.entitiesById[eid]) {
          const simName = gameStateRef.current.countries[eid]?.name ?? gameStateRef.current.republics[eid]?.name;
          setHoveredName(simName ?? geo.entitiesById[eid].common_name);
        } else {
          setHoveredName(null);
        }

        if (hoveredCountryId && hoveredCountryId !== eid) {
          map.setFeatureState({ source: 'countries', id: hoveredCountryId }, { hover: false });
          hoveredCountryId = null;
        }
        if (eid && eid !== hoveredCountryId) {
          map.setFeatureState({ source: 'countries', id: eid }, { hover: true });
          hoveredCountryId = eid;
        }
      });

      map.on('click', (e) => {
        const eid = pickLayerEntity(e.point);
        if (eid) {
          onSelectRef.current(eid);
        }
      });

      map.on('zoomend', () => setZoom(map.getZoom()));
      setMapReady(true);
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [geo]);

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  // Update GeoJSON sources when major border-changing events occur (German reunification / USSR dissolution)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('countries') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;

    const filteredFeatures = geo.boundaries.features.filter((f) => {
      const eid = (f.properties as Record<string, unknown> | null)?.entity_id;
      if (isGermanyUnified && (eid === 'east_germany_1990' || eid === 'west_germany_1990')) {
        return false;
      }
      if (isUssrDissolved && eid === 'ussr_1990') {
        return false;
      }
      if (isYugoslaviaDissolved && eid === 'yugoslavia_1990') {
        return false;
      }
      if (isCzechoslovakiaDissolved && eid === 'czechoslovakia_1990') {
        return false;
      }
      return true;
    });

    if (isGermanyUnified && geo.unifiedGermanyFeature) {
      filteredFeatures.push(geo.unifiedGermanyFeature);
    }

    src.setData({
      type: 'FeatureCollection',
      features: filteredFeatures,
    });
  }, [mapReady, geo, isGermanyUnified, isUssrDissolved, isYugoslaviaDissolved, isCzechoslovakiaDissolved]);

  // Dynamic map styling from live gameState & mapMode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    map.setPaintProperty('countries-fill', 'fill-color', buildCountryColorExpression(gameState, mapMode, geo));
    map.setPaintProperty('republics-fill', 'fill-color', buildRepublicColorExpression(gameState, mapMode));

    map.setFilter('world-successors-fill', ['in', ['get', 'entity_id'], ['literal', activeWorldSuccessorIds]]);
    map.setFilter('world-successors-border', ['in', ['get', 'entity_id'], ['literal', activeWorldSuccessorIds]]);
    map.setPaintProperty('world-successors-fill', 'fill-color', buildCountryColorExpression(gameState, mapMode, geo));

    const indepIds = independentRepIdsKey ? independentRepIdsKey.split(',') : [];
    map.setFilter('republics-sovereign-border', ['in', ['get', 'entity_id'], ['literal', indepIds]]);

    const ltRep = gameState.republics['lithuania_1990'];
    const ltColor =
      ltRep?.status === 'independent'
        ? '#4ade80'
        : ltRep?.blockadedByMoscow
          ? '#ef4444'
          : '#facc15';
    map.setPaintProperty('overlays-border', 'line-color', [
      'match',
      ['get', 'entity_id'],
      'lithuania_1990',
      ltRep?.status === 'independent' ? '#334155' : '#92400e',
      '#64748b',
    ]);
    map.setPaintProperty('overlays-fill', 'fill-color', [
      'match',
      ['get', 'entity_id'],
      'lithuania_1990',
      ltColor,
      '#cbd5e1',
    ]);

    const sel = selectedEntityId ?? '';
    map.setFilter('selected-country-outline', ['==', ['get', 'entity_id'], sel]);
    map.setFilter('selected-republic-outline', ['==', ['get', 'entity_id'], sel]);
  }, [mapReady, gameState, mapMode, selectedEntityId, geo]);

  // Fly to searched/selected location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.flyTo({
      center: [flyToTarget.lng, flyToTarget.lat],
      zoom: flyToTarget.zoom ?? 4.8,
      duration: 900,
    });
  }, [flyToTarget]);

  // Sync HTML label markers using MapLibre Marker API cleanly
  const markersRef = useRef<maplibregl.Marker[]>([]);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    for (const lbl of visibleLabels) {
      const el = document.createElement('div');
      el.className =
        'pointer-events-none select-none text-[10px] font-semibold tracking-wide text-slate-800/85 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] whitespace-nowrap';
      el.textContent =
        lbl.properties.entity_id === 'west_germany_1990' && !gameState.countries['east_germany_1990']
          ? 'Germany'
          : lbl.properties.text;
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat(lbl.geometry.coordinates)
        .addTo(map);
      markersRef.current.push(marker);
    }

    return () => {
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
    };
  }, [mapReady, visibleLabels, gameState.countries]);

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {hoveredName && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-slate-700/80 bg-slate-900/90 px-3 py-1 text-xs font-medium text-slate-100 shadow-lg">
          {hoveredName}
        </div>
      )}
    </div>
  );
}
