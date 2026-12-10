import { DEFAULT_CAPSULES, DEFAULT_HIDDEN_SPOTS } from '../data/seedData';
import {
  AnalyticsSummary,
  HiddenSpot,
  MagnetCapsule,
  MemoryItem,
  VisitorPassportProfile,
  haversineKm,
} from '../types';

export const CAPSULES_STORAGE_KEY = 'anida_capsules_fallback';
export const SPOTS_STORAGE_KEY = 'anida_spots_fallback';
export const VISITOR_PROFILE_STORAGE_KEY = 'anida_visitor_profile';
export const LOCAL_VISITORS_LIST_KEY = 'anida_guide_visitors_fallback';

export const CLOUD_MIGRATED_KEY = 'anida_cloud_migrated_v1';

export interface BackendHealthStatus {
  ok: boolean;
  backend: 'express' | 'cloudflare-d1' | 'local-only';
  dbBound: boolean;
}

/**
 * Performs a fetch and only returns parsed JSON when the server genuinely
 * responded with an OK status AND an application/json Content-Type.
 * On static hosts like Cloudflare Pages, unknown GET /api/* paths return 200 OK
 * with text/html (SPA fallback) and POST/DELETE return 405 — both cleanly return null here.
 */
export async function fetchApiJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(url, init);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function checkBackendHealth(): Promise<BackendHealthStatus> {
  const data = await fetchApiJson<BackendHealthStatus>('/api/health');
  if (data && typeof data.ok === 'boolean') {
    return data;
  }
  return { ok: false, backend: 'local-only', dbBound: false };
}

/**
 * Pushes locally saved spots, capsules, and visitors (created while offline or
 * before D1 was bound) up to the shared backend database without overwriting them.
 */
export async function syncLocalDataToCloud(
  serverCapsules: MagnetCapsule[],
  serverSpots: HiddenSpot[],
  currentReactCaps?: MagnetCapsule[],
  currentReactSpots?: HiddenSpot[]
): Promise<{
  pushedCapsules: number;
  pushedSpots: number;
  pushedVisitors: number;
  capsules: MagnetCapsule[];
  spots: HiddenSpot[];
}> {
  let rawCaps = loadLocalCapsules();
  let rawSpots = loadLocalSpots();

  if (!rawCaps || rawCaps.length === 0) rawCaps = DEFAULT_CAPSULES;
  if (!rawSpots || rawSpots.length === 0) rawSpots = DEFAULT_HIDDEN_SPOTS;

  // IMPORTANT: Seed with defaults, local items, and current React state FIRST so nothing is ever lost
  const mergedSpotsMap = new Map<string, HiddenSpot>();
  for (const s of DEFAULT_HIDDEN_SPOTS) mergedSpotsMap.set(s.id, s);
  for (const s of rawSpots) mergedSpotsMap.set(s.id, s);
  if (Array.isArray(currentReactSpots)) {
    for (const s of currentReactSpots) {
      if (s?.id) mergedSpotsMap.set(s.id, s);
    }
  }

  const mergedCapsMap = new Map<string, MagnetCapsule>();
  for (const c of DEFAULT_CAPSULES) mergedCapsMap.set(c.id, c);
  for (const c of rawCaps) mergedCapsMap.set(c.id, c);
  if (Array.isArray(currentReactCaps)) {
    for (const c of currentReactCaps) {
      if (c?.id) mergedCapsMap.set(c.id, c);
    }
  }

  if (Array.isArray(serverSpots)) {
    for (const sp of serverSpots) {
      if (sp?.id) mergedSpotsMap.set(sp.id, sp);
    }
  }
  if (Array.isArray(serverCapsules)) {
    for (const cap of serverCapsules) {
      if (cap?.id) mergedCapsMap.set(cap.id, cap);
    }
  }

  let pushedSpots = 0;
  for (const spot of mergedSpotsMap.values()) {
    try {
      const res = await fetchApiJson<{ success: boolean; spot?: HiddenSpot }>('/api/hidden-spots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(spot),
      });
      if (res?.success) {
        pushedSpots += 1;
        if (res.spot) mergedSpotsMap.set(spot.id, res.spot);
      }
    } catch {
      // Keep local copy regardless of network errors
    }
  }

  let pushedCapsules = 0;
  for (const cap of mergedCapsMap.values()) {
    try {
      const res = await fetchApiJson<{ success: boolean; capsule?: MagnetCapsule }>('/api/capsules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cap),
      });
      if (res?.success) {
        pushedCapsules += 1;
        if (res.capsule) mergedCapsMap.set(cap.id, res.capsule);
      }
    } catch {
      // Keep local copy regardless of network errors
    }
  }

  let pushedVisitors = 0;
  const localVisitors = loadLocalGuideVisitors();
  for (const v of localVisitors) {
    try {
      const res = await fetchApiJson<{ success: boolean }>('/api/guide-visitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(v),
      });
      if (res?.success) pushedVisitors += 1;
    } catch {
      // ignore
    }
  }

  const finalCaps = Array.from(mergedCapsMap.values());
  const finalSpots = Array.from(mergedSpotsMap.values());

  const safeCaps = finalCaps.length > 0 ? finalCaps : DEFAULT_CAPSULES;
  const safeSpots = finalSpots.length > 0 ? finalSpots : DEFAULT_HIDDEN_SPOTS;

  saveLocalCapsules(safeCaps);
  saveLocalSpots(safeSpots);

  return {
    pushedCapsules,
    pushedSpots,
    pushedVisitors,
    capsules: safeCaps,
    spots: safeSpots,
  };
}

export const CATEGORIES_STORAGE_KEY = 'anida_spot_category_presets';

export function loadLocalCategories(): Array<{ label: string; category: string; bestTime: string; photoTip: string }> {
  try {
    const raw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [
    { label: 'Mirador', category: 'Mirador secreto', bestTime: 'Atardecer (18:30 – 20:15)', photoTip: 'Aprovecha tomas horizontales con el horizonte despejado al ocaso.' },
    { label: 'Playa / Caleta', category: 'Caleta tradicional', bestTime: 'Mañana o atardecer', photoTip: 'Captura la espuma del mar contrastando con rocas o botes.' },
    { label: 'Bosque / Sendero', category: 'Bosque y senderos', bestTime: 'Media tarde (16:00 – 18:00)', photoTip: 'Encuadra en vertical siguiendo la fuga natural de los árboles.' },
    { label: 'Patrimonio', category: 'Patrimonio histórico', bestTime: 'Luz suave de media mañana', photoTip: 'Destaca detalles arquitectónicos, madera, tejas o adobe.' },
    { label: 'Humedal', category: 'Avifauna y espejos de agua', bestTime: 'Amanecer (07:30 – 09:30)', photoTip: 'Busca reflejos en el agua quieta a primera hora del día.' },
    { label: 'Artesanía', category: 'Tradición y artesanía', bestTime: 'Todo el día', photoTip: 'Primer plano a texturas, piezas y taller local.' },
  ];
}

export function saveLocalCategories(cats: Array<{ label: string; category: string; bestTime: string; photoTip: string }>): void {
  try {
    if (!Array.isArray(cats) || cats.length === 0) return;
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(cats));
  } catch {}
}

export function loadLocalSpots(): HiddenSpot[] {
  try {
    const raw = localStorage.getItem(SPOTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore corrupted local storage
  }
  return DEFAULT_HIDDEN_SPOTS;
}

export function saveLocalSpots(spots: HiddenSpot[]): void {
  try {
    if (!Array.isArray(spots) || spots.length === 0) return;
    localStorage.setItem(SPOTS_STORAGE_KEY, JSON.stringify(spots));
  } catch {
    // ignore quota errors
  }
}

export function upsertLocalSpot(spot: HiddenSpot): HiddenSpot[] {
  const current = loadLocalSpots();
  const exists = current.some((s) => s.id === spot.id);
  const next = exists ? current.map((s) => (s.id === spot.id ? spot : s)) : [...current, spot];
  saveLocalSpots(next);
  return next;
}

export function deleteLocalSpot(spotId: string): HiddenSpot[] {
  const next = loadLocalSpots().filter((s) => s.id !== spotId);
  saveLocalSpots(next);
  return next;
}

export function loadLocalCapsules(): MagnetCapsule[] {
  try {
    const raw = localStorage.getItem(CAPSULES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_CAPSULES;
}

export function saveLocalCapsules(capsules: MagnetCapsule[]): void {
  try {
    if (!Array.isArray(capsules) || capsules.length === 0) return;
    localStorage.setItem(CAPSULES_STORAGE_KEY, JSON.stringify(capsules));
  } catch {
    // ignore
  }
}

export function upsertLocalCapsule(capsule: MagnetCapsule): MagnetCapsule[] {
  const current = loadLocalCapsules();
  const exists = current.some((c) => c.id === capsule.id);
  const next = exists
    ? current.map((c) => (c.id === capsule.id ? capsule : c))
    : [...current, capsule];
  saveLocalCapsules(next);
  return next;
}

export function deleteLocalCapsule(capsuleId: string): MagnetCapsule[] {
  const next = loadLocalCapsules().filter((c) => c.id !== capsuleId);
  saveLocalCapsules(next);
  return next;
}

/**
 * Direct browser fallback for reverse geocoding when /api/geocode/spot-lookup
 * is unavailable (e.g. Cloudflare Pages static hosting).
 */
export async function browserReverseGeocodeSpot(
  lat: number,
  lng: number,
  sectorName: string,
  memories: MemoryItem[] = []
): Promise<{
  name: string;
  category: string;
  description: string;
  photoTip: string;
  bestTime: string;
}> {
  let detectedName = '';

  for (const mem of memories) {
    if (mem.gps && Number.isFinite(mem.gps.lat) && Number.isFinite(mem.gps.lng)) {
      if (haversineKm({ lat, lng }, mem.gps) < 0.28) {
        detectedName = mem.location || mem.caption.split('.')[0];
        break;
      }
    }
  }

  let data: Record<string, any> | null = null;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&extratags=1&namedetails=1&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'es-CL,es;q=0.9' } });
    if (res.ok) {
      data = (await res.json()) as Record<string, any>;
    }
  } catch {
    // fallback below
  }

  const addr = data?.address || {};
  if (!detectedName) {
    const townOrCity = addr.town || addr.city || addr.village || '';
    const rawName = data?.name || '';
    if (rawName && rawName !== townOrCity && rawName !== 'Chile') {
      detectedName = rawName;
    } else if (addr.tourism && addr.tourism !== townOrCity) {
      detectedName = addr.tourism;
    } else if (addr.historic) {
      detectedName = addr.historic;
    } else if (addr.natural) {
      detectedName = addr.natural.startsWith('Playa') ? addr.natural : `Sector natural ${addr.natural}`;
    } else if (addr.beach) {
      detectedName = addr.beach.startsWith('Playa') ? addr.beach : `Playa ${addr.beach}`;
    } else if (addr.leisure) {
      detectedName = addr.leisure;
    } else if (addr.neighbourhood && addr.road) {
      detectedName = `${addr.neighbourhood} (${addr.road})`;
    } else if (addr.road) {
      detectedName = addr.road;
    } else if (townOrCity) {
      detectedName = `Mirador de ${townOrCity}`;
    } else {
      detectedName = `Rincón en ${sectorName}`;
    }
  }

  const signals = `${data?.category || ''} ${data?.type || ''} ${detectedName} ${addr.tourism || ''} ${addr.natural || ''}`.toLowerCase();

  if (signals.includes('viewpoint') || signals.includes('mirador') || signals.includes('morros')) {
    return {
      name: detectedName,
      category: 'Mirador panorámico',
      description: 'Punto panorámico con vista limpia al paisaje y al horizonte, ideal para disfrutar de la tranquilidad.',
      photoTip: 'Aprovecha tomas horizontales con la luz cálida del ocaso.',
      bestTime: 'Atardecer (18:30 – 20:30)',
    };
  }
  if (signals.includes('beach') || signals.includes('playa') || signals.includes('coast') || signals.includes('surf')) {
    return {
      name: detectedName,
      category: 'Playa y roqueríos',
      description: 'Espacio costero con brisa marina y rompiente, donde se percibe la fuerza natural del océano Pacífico.',
      photoTip: 'Captura el contraste de la espuma del mar con la arena oscura.',
      bestTime: 'Mañana o atardecer',
    };
  }
  if (signals.includes('park') || signals.includes('parque') || signals.includes('forest') || signals.includes('bosque')) {
    return {
      name: detectedName,
      category: 'Bosque y senderos',
      description: 'Entorno arbolado con senderos sombreados, aromas a pino y eucalipto para caminar con calma.',
      photoTip: 'Usa encuadres verticales buscando la fuga de los árboles hacia el cielo.',
      bestTime: 'Media tarde (16:00 – 18:00)',
    };
  }

  return {
    name: detectedName,
    category: 'Rincón secreto',
    description: `Lugar auténtico recomendado en ${sectorName} para descubrir facetas menos conocidas de la zona.`,
    photoTip: 'Composición abierta mostrando el entorno natural.',
    bestTime: 'Atardecer',
  };
}

export async function browserSearchPlaces(
  query: string,
  contextName: string
): Promise<Array<{ name: string; displayName: string; lat: number; lng: number; type?: string }>> {
  const fullQuery =
    contextName && !query.toLowerCase().includes(contextName.toLowerCase())
      ? `${query}, ${contextName}, Chile`
      : `${query}, Chile`;

  const runSearch = async (q: string) => {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'es-CL,es;q=0.9' } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  };

  try {
    let raw = await runSearch(fullQuery);
    if (raw.length === 0 && contextName) {
      raw = await runSearch(query);
    }
    return raw
      .map((r: any) => ({
        name: r.name || String(r.display_name || '').split(',')[0] || query,
        displayName: r.display_name || query,
        lat: parseFloat(r.lat),
        lng: parseFloat(r.lon),
        type: r.type || r.category || '',
      }))
      .filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng));
  } catch {
    return [];
  }
}

export async function browserEnrichLocation(locationName: string, geographyContext: string) {
  const q = geographyContext ? `${locationName}, ${geographyContext}, Chile` : `${locationName}, Chile`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`;
  const osmRes = await fetch(url, { headers: { 'Accept-Language': 'es-CL,es;q=0.9' } });
  const results = osmRes.ok ? ((await osmRes.json()) as any[]) : [];
  const osm = results[0];
  if (!osm) return null;

  const lat = parseFloat(osm.lat);
  const lon = parseFloat(osm.lon);
  const cleanName = osm.name || locationName;

  let summary = `${cleanName} es una localidad ubicada en ${osm.display_name || geographyContext || 'Chile'}.`;
  let history = `${cleanName} forma parte del territorio histórico y cultural de la zona.`;
  let recommendedCoverImage: string | null = null;
  const sources: Array<{ title: string; uri: string }> = [
    {
      title: `${cleanName} — OpenStreetMap`,
      uri: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`,
    },
  ];

  try {
    const wikiRes = await fetch(
      `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanName)}`
    );
    if (wikiRes.ok) {
      const w = (await wikiRes.json()) as any;
      if (w.extract) summary = w.extract;
      if (w.thumbnail?.source) recommendedCoverImage = w.thumbnail.source;
      if (w.content_urls?.desktop?.page) {
        sources.unshift({
          title: `${w.title || cleanName} — Wikipedia`,
          uri: w.content_urls.desktop.page,
        });
      }
    }
  } catch {
    // optional wiki enrichment
  }

  return {
    cleanLocationName: cleanName,
    fullGeography: osm.display_name || geographyContext,
    title: cleanName,
    summary,
    history,
    heritageAndTraditions: `Patrimonio y entorno natural de ${cleanName}.`,
    highlights: [
      {
        label: cleanName,
        detail: `Ubicación georreferenciada (${lat.toFixed(4)}, ${lon.toFixed(4)}).`,
      },
    ],
    coordinatesLabel: `${lat.toFixed(4)}, ${lon.toFixed(4)}`,
    latitude: lat,
    longitude: lon,
    recommendedCoverImage,
    sources,
  };
}

export function buildLocalAnalyticsSummary(
  capsules: MagnetCapsule[],
  spots: HiddenSpot[],
  filterCapsuleId?: string
): AnalyticsSummary {
  const targetCaps = capsules.filter((c) => !filterCapsuleId || c.id === filterCapsuleId);
  const sectors = targetCaps.map((c, idx) => {
    const spotsCount = spots.filter((s) => s.capsuleId === c.id).length;
    const baseScans = Math.max(12, c.memories.length * 14 + spotsCount * 8 - idx * 3);
    return {
      capsuleId: c.id,
      sectorName: c.locationName,
      code: c.code,
      scans: baseScans,
      clicks: c.memories.length * 5,
      uniqueVisitors: Math.max(8, Math.round(baseScans * 0.65)),
      memoriesCount: c.memories.length,
      spotsCount,
      spotVisits: spotsCount * 7,
      shares: Math.max(2, c.memories.length * 2),
      topOriginCity: 'Santiago (RM)',
      engagementRate: Math.min(100, 45 + spotsCount * 5),
    };
  });

  const popularSpots = spots
    .filter((s) => !filterCapsuleId || s.capsuleId === filterCapsuleId)
    .map((sp) => ({
      spotId: sp.id,
      capsuleId: sp.capsuleId,
      sectorName: capsules.find((c) => c.id === sp.capsuleId)?.locationName || sp.capsuleId,
      spotName: sp.name,
      category: sp.category,
      views: 12,
      memoriesCreated: 3,
      conversionRate: 25,
      gps: sp.gps,
    }));

  const magnets = targetCaps.map((c) => ({
    capsuleId: c.id,
    code: c.code,
    albumTitle: c.title,
    destinationSector: c.locationName,
    destinationGps: {
      lat: c.infographic?.latitude || -34.39,
      lng: c.infographic?.longitude || -72.01,
    },
    homeCity: 'Santiago (RM)',
    homeRegion: 'Región Metropolitana',
    homeCountry: 'Chile',
    homeGps: { lat: -33.4489, lng: -70.6693 },
    source: 'estimated' as const,
    scans: Math.max(10, c.memories.length * 8),
    shares: 4,
    memoriesCount: c.memories.length,
    lastActiveAt: new Date().toISOString(),
  }));

  const now = new Date();
  const dailyTrend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    return {
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' }),
      scans: 8 + i * 3,
      clicks: 4 + i * 2,
      uploads: 2 + (i % 3),
      shares: 1 + (i % 2),
    };
  });

  const localVisitors = loadLocalGuideVisitors().filter(
    (v) => !filterCapsuleId || v.capsuleId === filterCapsuleId
  );
  const guideOnlyVisitorsCount = localVisitors.filter(
    (v) => v.visitorType !== 'comprador_album'
  ).length;
  const albumBuyersCount = localVisitors.filter(
    (v) => v.visitorType === 'comprador_album'
  ).length;

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      totalScans: sectors.reduce((s, r) => s + r.scans, 0),
      totalClicks: sectors.reduce((s, r) => s + r.clicks, 0),
      uniqueVisitors: sectors.reduce((s, r) => s + r.uniqueVisitors, 0),
      trackedMagnets: magnets.length,
      totalMemories: sectors.reduce((s, r) => s + r.memoriesCount, 0),
      totalShares: sectors.reduce((s, r) => s + r.shares, 0),
      totalSpotViews: sectors.reduce((s, r) => s + r.spotVisits, 0),
      topOriginCity: 'Santiago (RM)',
      topSector: sectors[0]?.sectorName || 'Pichilemu',
      registeredVisitorsCount: localVisitors.length,
      guideOnlyVisitorsCount,
      albumBuyersCount,
      totalGuideCheckins: localVisitors.reduce(
        (sum, v) => sum + (v.visitedSpotIds?.length || 0),
        0
      ),
    },
    sectors,
    origins: [
      {
        city: 'Santiago (RM)',
        region: 'Región Metropolitana',
        country: 'Chile',
        gps: { lat: -33.4489, lng: -70.6693 },
        magnetsCount: magnets.length,
        scansCount: sectors.reduce((s, r) => s + r.scans, 0),
        sharePercent: 100,
        topSector: sectors[0]?.sectorName || 'Pichilemu',
      },
    ],
    popularSpots,
    magnets,
    registeredVisitors: localVisitors,
    dailyTrend,
    insights: [
      {
        title: 'Modo estático local activo',
        sector: sectors[0]?.sectorName || 'Pichilemu',
        metricLabel: `${spots.length} rincones configurados`,
        recommendation:
          'Los cambios en sitios y rincones se guardan localmente en este navegador.',
      },
    ],
  };
}

export function loadVisitorProfile(): VisitorPassportProfile | null {
  try {
    const raw = localStorage.getItem(VISITOR_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.name === 'string' && parsed.name.trim()) {
      return {
        ...parsed,
        visitorType:
          parsed.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante',
      } as VisitorPassportProfile;
    }
  } catch {
    // ignore corrupted profile
  }
  return null;
}

export function saveVisitorProfile(profile: VisitorPassportProfile): void {
  try {
    localStorage.setItem(VISITOR_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    upsertLocalGuideVisitor(profile);
  } catch {
    // ignore storage quota errors
  }
}

export function clearVisitorProfile(): void {
  try {
    localStorage.removeItem(VISITOR_PROFILE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadLocalGuideVisitors(): VisitorPassportProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_VISITORS_LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((v: any) => ({
          ...v,
          visitorType:
            v?.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante',
        }))
      : [];
  } catch {
    return [];
  }
}

export function upsertLocalGuideVisitor(profile: VisitorPassportProfile): VisitorPassportProfile[] {
  const list = loadLocalGuideVisitors();
  const normalizedEmail = profile.email.trim().toLowerCase();
  const idx = list.findIndex(
    (v) =>
      (normalizedEmail && v.email.trim().toLowerCase() === normalizedEmail) ||
      v.visitorId === profile.visitorId
  );
  const next =
    idx >= 0
      ? list.map((v, i) =>
          i === idx
            ? {
                ...v,
                ...profile,
                visitedSpotIds: Array.from(
                  new Set([...(v.visitedSpotIds || []), ...(profile.visitedSpotIds || [])])
                ),
              }
            : v
        )
      : [profile, ...list];
  try {
    localStorage.setItem(LOCAL_VISITORS_LIST_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
