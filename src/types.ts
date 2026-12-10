export type VerticalMode = 'turismo' | 'evento';
export type UserRole = 'virgen' | 'propietario' | 'visitante';
export type ActiveView = 'welcome' | 'home' | 'keychain' | 'guide';
export type GalleryLayout = 'mosaic' | 'masonry' | 'slideshow' | 'map' | 'spots';
export type MediaOrientation = 'landscape' | 'portrait' | 'square';
export type OrientationFilter = 'all' | MediaOrientation;
export type StorySortMode = 'chronological' | 'geographic' | 'fun' | 'custom';

export type VisitorSegmentType = 'guia_visitante' | 'comprador_album';

export interface SpotCheckinEntry {
  id: string;
  timestamp: string;
  visitorLabel?: string;
  visitorType?: VisitorSegmentType;
}

export interface HiddenSpot {
  id: string;
  capsuleId: string;
  name: string;
  category: string;
  description: string;
  photoTip: string;
  bestTime?: string;
  imageUrl: string;
  tiktokUrl?: string;
  gps: { lat: number; lng: number };
  hasMiniSite?: boolean;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerWebsite?: string;
  checkinsCount?: number;
  checkinReward?: string;
  recentCheckins?: SpotCheckinEntry[];
}

export type AnalyticsEventType =
  | 'nfc_scan'
  | 'album_view'
  | 'memory_click'
  | 'spot_view'
  | 'memory_upload'
  | 'story_share'
  | 'magnet_checkin'
  | 'owner_config';

export interface MagnetLocationRecord {
  capsuleId: string;
  code: string;
  albumTitle: string;
  destinationSector: string;
  destinationGps: { lat: number; lng: number };
  homeCity: string;
  homeRegion: string;
  homeCountry: string;
  homeGps: { lat: number; lng: number };
  source: 'gps' | 'manual' | 'estimated';
  scans: number;
  clicks?: number;
  shares: number;
  memoriesCount: number;
  lastActiveAt: string;
}

export interface SectorAnalyticsRow {
  capsuleId: string;
  sectorName: string;
  code: string;
  scans: number;
  clicks: number;
  uniqueVisitors: number;
  memoriesCount: number;
  spotsCount: number;
  spotVisits: number;
  shares: number;
  topOriginCity: string;
  engagementRate: number;
}

export interface OriginCityRow {
  city: string;
  region: string;
  country: string;
  gps: { lat: number; lng: number };
  magnetsCount: number;
  scansCount: number;
  sharePercent: number;
  topSector: string;
}

export interface SpotPopularityRow {
  spotId: string;
  capsuleId: string;
  sectorName: string;
  spotName: string;
  category: string;
  views: number;
  memoriesCreated: number;
  conversionRate: number;
  gps: { lat: number; lng: number };
}

export interface TourismInsight {
  title: string;
  sector: string;
  metricLabel: string;
  recommendation: string;
}

export interface VisitorPassportProfile {
  visitorId: string;
  name: string;
  email: string;
  phone?: string;
  originCity?: string;
  visitorType: VisitorSegmentType;
  albumCode?: string;
  capsuleId: string;
  visitedSpotIds: string[];
  registeredAt: string;
  updatedAt: string;
}

export interface AnalyticsSummary {
  generatedAt: string;
  totals: {
    totalScans: number;
    totalClicks: number;
    uniqueVisitors: number;
    trackedMagnets: number;
    totalMemories: number;
    totalShares: number;
    totalSpotViews: number;
    topOriginCity: string;
    topSector: string;
    registeredVisitorsCount?: number;
    guideOnlyVisitorsCount?: number;
    albumBuyersCount?: number;
    totalGuideCheckins?: number;
  };
  sectors: SectorAnalyticsRow[];
  origins: OriginCityRow[];
  popularSpots: SpotPopularityRow[];
  magnets: MagnetLocationRecord[];
  registeredVisitors?: VisitorPassportProfile[];
  dailyTrend: Array<{
    date: string;
    label: string;
    scans: number;
    clicks?: number;
    uploads: number;
    shares: number;
  }>;
  insights: TourismInsight[];
}

export interface InfographicHighlight {
  label: string;
  detail: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface InfographicData {
  fullGeography: string;
  summary: string;
  history: string;
  heritageAndTraditions: string;
  highlights: InfographicHighlight[];
  coordinatesLabel: string;
  latitude: number;
  longitude: number;
  sources: GroundingSource[];
}

export interface MemoryItem {
  id: string;
  type: 'image' | 'video';
  orientation?: MediaOrientation;
  featured?: boolean;
  url: string;
  caption: string;
  date: string;
  timestamp?: string;
  dayLabel?: string;
  location: string;
  author?: string;
  duration?: string;
  gps?: { lat: number; lng: number };
}

export const DEFAULT_MAX_PHOTOS = 30;
export const DEFAULT_MAX_VIDEOS = 5;
export const MAX_VIDEO_SECONDS = 15;

export interface MagnetCapsule {
  id: string;
  tagUrl: string;
  mode: VerticalMode;
  code: string;
  title: string;
  subtitle: string;
  batch: string;
  locationName: string;
  coverImage: string;
  spotifyUrl?: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerWebsite?: string;
  isLocked?: boolean;
  pin: string;
  maxSlots: number;
  maxPhotos?: number;
  maxVideos?: number;
  infographic: InfographicData;
  memories: MemoryItem[];
}

export function sanitizeHttpUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function parseSpotifyEmbedUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const webMatch = trimmed.match(
    /^https?:\/\/open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/i
  );
  if (webMatch) {
    return `https://open.spotify.com/embed/${webMatch[1].toLowerCase()}/${webMatch[2]}?utm_source=generator&theme=0`;
  }
  const uriMatch = trimmed.match(
    /^spotify:(track|album|playlist|episode|show):([a-zA-Z0-9]+)$/i
  );
  if (uriMatch) {
    return `https://open.spotify.com/embed/${uriMatch[1].toLowerCase()}/${uriMatch[2]}?utm_source=generator&theme=0`;
  }
  return null;
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function sortMemoriesForStory(
  memories: MemoryItem[],
  mode: StorySortMode,
  fallbackCenter: { lat: number; lng: number },
  funSeed = 0
): MemoryItem[] {
  if (memories.length <= 1) return [...memories];

  if (mode === 'custom') {
    return [...memories];
  }

  if (mode === 'chronological') {
    return [...memories].sort((a, b) => {
      const ta = a.timestamp ? Date.parse(a.timestamp) : NaN;
      const tb = b.timestamp ? Date.parse(b.timestamp) : NaN;
      if (!Number.isNaN(ta) && !Number.isNaN(tb)) {
        return ta - tb;
      }
      return a.date.localeCompare(b.date, 'es');
    });
  }

  if (mode === 'geographic') {
    const withCoords = memories.map((m, idx) => ({
      m,
      pos: m.gps || {
        lat: fallbackCenter.lat + idx * 0.002,
        lng: fallbackCenter.lng + idx * 0.002,
      },
    }));
    // Start from northernmost point for a cohesive coastal/geographic sweep
    withCoords.sort((a, b) => b.pos.lat - a.pos.lat);
    const remaining = [...withCoords];
    const ordered: typeof withCoords = [];
    let current = remaining.shift()!;
    ordered.push(current);

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversineKm(current.pos, remaining[i].pos);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      current = remaining.splice(bestIdx, 1)[0];
      ordered.push(current);
    }
    return ordered.map((item) => item.m);
  }

  // 'fun' mode: Lead with featured/videos, then seeded dynamic mix alternating orientations
  const list = [...memories];
  const scored = list.map((m, i) => {
    const hash = Math.sin((i + 1) * (funSeed + 7.31)) * 10000;
    const rand = hash - Math.floor(hash);
    const bonus = m.featured ? -2 : m.type === 'video' ? -1 : 0;
    return { m, score: bonus + rand };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored.map((s) => s.m);
}
