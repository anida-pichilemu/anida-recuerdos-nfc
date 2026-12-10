/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Upload,
  Play,
  Pause,
  Plus,
  Layers,
  ChevronRight,
  ChevronLeft,
  Trash2,
  Lock,
  Send,
  X,
  ExternalLink,
  ShieldCheck,
  BookOpen,
  Compass,
  AlertCircle,
  Image as ImageIcon,
  Edit3,
  Check,
  ArrowLeft,
  LayoutGrid,
  Columns,
  MonitorPlay,
  Star,
  Map as MapIcon,
  Share2,
  Calendar,
  Sparkles,
  ListOrdered,
  Shuffle,
  ArrowUpDown,
  Camera,
  Clock,
  Globe2,
  BarChart3,
  Link2,
  Loader2,
  Copy,
  Navigation,
  Music,
  Film,
  Eye,
  Briefcase,
  Globe,
  UserPlus,
  UserCheck,
  Database,
  RefreshCw,
} from 'lucide-react';
import {
  UserRole,
  ActiveView,
  GalleryLayout,
  MediaOrientation,
  OrientationFilter,
  StorySortMode,
  HiddenSpot,
  MemoryItem,
  MagnetCapsule,
  AnalyticsEventType,
  VisitorPassportProfile,
  sortMemoriesForStory,
  parseSpotifyEmbedUrl,
  sanitizeHttpUrl,
  DEFAULT_MAX_PHOTOS,
  DEFAULT_MAX_VIDEOS,
  MAX_VIDEO_SECONDS,
} from './types';
import ExifReader from 'exifreader';
import StoryTimelineMap from './components/StoryTimelineMap';
import ShareStoryModal from './components/ShareStoryModal';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import NfcLinkCreator from './components/NfcLinkCreator';
import HiddenSpotsConfigurator from './components/HiddenSpotsConfigurator';
import SiteSupportViewer from './components/SiteSupportViewer';
import AdminManualAndPitch from './components/AdminManualAndPitch';
import OwnerVisitorPortal from './components/OwnerVisitorPortal';
import SpotMiniSiteModal from './components/SpotMiniSiteModal';
import SimpleGuideView from './components/SimpleGuideView';
import VisitorPassportModal from './components/VisitorPassportModal';
import { DEFAULT_CAPSULES, DEFAULT_HIDDEN_SPOTS } from './data/seedData';
import {
  BackendHealthStatus,
  checkBackendHealth,
  deleteLocalCapsule,
  deleteLocalSpot,
  fetchApiJson,
  fetchBootstrapData,
  hasPendingLocalSync,
  loadLocalCapsules,
  loadLocalSpots,
  loadVisitorProfile,
  markLocalDirty,
  mergeUnsyncedLocalWithServer,
  saveLocalCapsules,
  saveLocalSpots,
  saveVisitorProfile,
  syncLocalDataToCloud,
  upsertLocalCapsule,
  upsertLocalSpot,
} from './utils/apiFallback';

const COVER_PRESETS = [
  {
    label: 'Costa y Acantilados (Horizontal)',
    url: '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
  },
  {
    label: 'Sendero Costero (Vertical)',
    url: '/src/assets/images/memory_vertical_surf_cliff_1796841152290.jpg',
  },
  {
    label: 'Mesa frente al Mar (Cuadrada)',
    url: '/src/assets/images/memory_square_coastal_picnic_1796841153123.jpg',
  },
  {
    label: 'Bosque y Playa (Vertical)',
    url: '/src/assets/images/memory_vertical_pine_trail_1796841153467.jpg',
  },
  {
    label: 'Fogata en la Arena (Cuadrada)',
    url: '/src/assets/images/memory_square_beach_bonfire_1796841153842.jpg',
  },
  {
    label: 'Iglesia Rural / Campo',
    url: '/src/assets/images/ciruelos_iglesia_rural_1796838161985.jpg',
  },
  {
    label: 'Taller de Greda / Artesanía',
    url: '/src/assets/images/panul_alfareria_greda_1796838163492.jpg',
  },
  {
    label: 'Salinas y Estuario',
    url: '/src/assets/images/cahuil_salinas_estuario_1796838163404.jpg',
  },
  {
    label: 'Evento / Graduación',
    url: '/src/assets/images/generacion_cuarto_medio_1796838163932.jpg',
  },
];

function classifyRatio(width: number, height: number): MediaOrientation {
  if (!width || !height) return 'landscape';
  const ratio = width / height;
  if (ratio > 1.18) return 'landscape';
  if (ratio < 0.85) return 'portrait';
  return 'square';
}

function orientationLabel(orientation: MediaOrientation): string {
  if (orientation === 'portrait') return 'Vertical';
  if (orientation === 'square') return 'Cuadrada';
  return 'Horizontal';
}

function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  onDimensionsDetected,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  onDimensionsDetected?: (orientation: MediaOrientation) => void;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-stone-200 text-stone-500 p-4 text-center ${className}`}
      >
        <ImageIcon className="w-7 h-7 mb-2 opacity-60" />
        <span className="text-xs font-medium text-stone-700 line-clamp-2">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        if (onDimensionsDetected) {
          const img = e.currentTarget;
          onDimensionsDetected(classifyRatio(img.naturalWidth, img.naturalHeight));
        }
      }}
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

function resolveInitialAppBoot() {
  const initialCapsules = loadLocalCapsules();
  const initialSpots = loadLocalSpots();
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();

  const urlLugar = params.get('lugar');
  const urlOrden = params.get('orden') as StorySortMode | null;
  const urlRincon = params.get('rincon');
  const urlGuia = params.get('guia');

  const isConfiguratorParam =
    params.get('configurador') === '1' ||
    params.get('modo') === 'editor' ||
    params.get('owner') === '1';

  const isPortalParam =
    params.get('portal') === '1' ||
    params.get('admin') === '1' ||
    params.get('dueno') === '1';

  const isCheckinParam =
    params.get('checkin') === '1' ||
    params.get('visita') === 'qr';

  const initialSpot = urlRincon
    ? initialSpots.find((s) => s.id === urlRincon) || null
    : null;

  const targetCapsuleId =
    urlLugar || urlGuia || (initialSpot && !urlLugar && !urlGuia ? initialSpot.capsuleId : null);

  const initialCapsule =
    (targetCapsuleId ? initialCapsules.find((c) => c.id === targetCapsuleId) : null) ||
    initialCapsules.find((c) => c.id === 'pichilemu-042') ||
    initialCapsules[0] ||
    null;

  const hasValidOrden = Boolean(
    urlOrden && ['chronological', 'geographic', 'fun', 'custom'].includes(urlOrden)
  );

  const isWalkinRincon = Boolean(
    initialSpot && !isPortalParam && !urlLugar && !isConfiguratorParam
  );

  const initialRole: UserRole =
    isConfiguratorParam || isPortalParam ? 'propietario' : 'visitante';

  const initialActiveView: ActiveView =
    urlGuia || isWalkinRincon ? 'guide' : 'home';

  return {
    initialCapsules,
    initialSpots,
    initialCapsule,
    initialActiveTagId: initialCapsule?.id || 'pichilemu-042',
    initialRole,
    initialActiveView,
    initialGalleryLayout: (hasValidOrden ? 'map' : 'mosaic') as GalleryLayout,
    initialSortMode: (hasValidOrden && urlOrden ? urlOrden : 'chronological') as StorySortMode,
    initialIsConfiguratorSession: isConfiguratorParam || (isPortalParam && !urlRincon),
    initialShowOwnerVisitorPortal: isPortalParam && !urlRincon,
    initialIsWalkinGuideSession: Boolean(urlGuia) || isWalkinRincon,
    initialMiniSiteSpot: initialSpot,
    initialMiniSiteMode: (initialSpot && isPortalParam ? 'owner' : 'public') as 'public' | 'owner',
    initialMiniSiteCanManage: Boolean(initialSpot && isPortalParam),
    initialMiniSiteIsCheckin: Boolean(initialSpot && !isPortalParam && isCheckinParam),
    initialCheckinMessage:
      isCheckinParam && !urlRincon
        ? '¡Visita registrada con éxito en el lugar! Bienvenido a ANIDA Recuerdos.'
        : '',
  };
}

export default function App() {
  const [initialBoot] = useState(() => resolveInitialAppBoot());
  const [capsules, setCapsules] = useState<MagnetCapsule[]>(initialBoot.initialCapsules);
  const [hiddenSpots, setHiddenSpots] = useState<HiddenSpot[]>(initialBoot.initialSpots);
  const [activeTagId, setActiveTagId] = useState<string>(initialBoot.initialActiveTagId);
  const [capsule, setCapsule] = useState<MagnetCapsule | null>(initialBoot.initialCapsule);

  const [role, setRole] = useState<UserRole>(initialBoot.initialRole);
  const [activeView, setActiveView] = useState<ActiveView>(initialBoot.initialActiveView);
  const [galleryLayout, setGalleryLayout] = useState<GalleryLayout>(initialBoot.initialGalleryLayout);
  const [storySortMode, setStorySortMode] = useState<StorySortMode>(initialBoot.initialSortMode);
  const [funSeed, setFunSeed] = useState<number>(1);
  const [focusedSpotId, setFocusedSpotId] = useState<string | null>(null);
  const [orientationFilter, setOrientationFilter] = useState<OrientationFilter>('all');
  const [detectedOrientations, setDetectedOrientations] = useState<
    Record<string, MediaOrientation>
  >({});

  // Slideshow state
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [isSlideshowPlaying, setIsSlideshowPlaying] = useState<boolean>(false);

  // Modals
  const [showPlaceInfoModal, setShowPlaceInfoModal] = useState<boolean>(false);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [showEditPlaceModal, setShowEditPlaceModal] = useState<boolean>(false);
  const [showShareModal, setShowShareModal] = useState<boolean>(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState<number | null>(null);
  const [showOwnerVisitorPortal, setShowOwnerVisitorPortal] = useState<boolean>(
    initialBoot.initialShowOwnerVisitorPortal
  );
  const [activeMiniSiteSpot, setActiveMiniSiteSpot] = useState<HiddenSpot | null>(
    initialBoot.initialMiniSiteSpot
  );
  const [activeMiniSiteMode, setActiveMiniSiteMode] = useState<'public' | 'owner'>(
    initialBoot.initialMiniSiteMode
  );
  const [activeMiniSiteCanManage, setActiveMiniSiteCanManage] = useState<boolean>(
    initialBoot.initialMiniSiteCanManage
  );
  const [activeMiniSiteIsCheckin, setActiveMiniSiteIsCheckin] = useState<boolean>(
    initialBoot.initialMiniSiteIsCheckin
  );
  const [isWalkinGuideSession, setIsWalkinGuideSession] = useState<boolean>(
    initialBoot.initialIsWalkinGuideSession
  );
  const [unlockedSpotIds, setUnlockedSpotIds] = useState<string[]>([]);
  const [checkinWelcomeMessage, setCheckinWelcomeMessage] = useState<string>(
    initialBoot.initialCheckinMessage
  );
  const [visitorProfile, setVisitorProfile] = useState<VisitorPassportProfile | null>(() =>
    loadVisitorProfile()
  );
  const [showVisitorModal, setShowVisitorModal] = useState<boolean>(false);
  const [chosenNextSpotId, setChosenNextSpotId] = useState<string | null>(null);

  // Edit active user place state
  const [editPlaceName, setEditPlaceName] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editGeography, setEditGeography] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editCover, setEditCover] = useState('');
  const [editSpotifyUrl, setEditSpotifyUrl] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editOwnerPhone, setEditOwnerPhone] = useState('');
  const [editOwnerEmail, setEditOwnerEmail] = useState('');
  const [editOwnerWebsite, setEditOwnerWebsite] = useState('');
  const [showSpotifyPlayer, setShowSpotifyPlayer] = useState(false);

  // Upload memory modal state
  const [newCaption, setNewCaption] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newLocationLabel, setNewLocationLabel] = useState('');
  const [newDayLabel, setNewDayLabel] = useState('');
  const [newGps, setNewGps] = useState<{ lat: number; lng: number } | null>(null);
  const [extractedExifNotice, setExtractedExifNotice] = useState<string>('');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string>('');
  const [uploadedMediaType, setUploadedMediaType] = useState<'image' | 'video'>('image');
  const [uploadedOrientation, setUploadedOrientation] =
    useState<MediaOrientation>('landscape');
  const [uploadedFeatured, setUploadedFeatured] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string>('');

  // Hidden Backend Configurator & Role Test Panel (Hold or double-click "ANIDA Recuerdos")
  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [passwordError, setPasswordError] = useState<boolean>(false);
  const [showPrototypePanel, setShowPrototypePanel] = useState<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);
  const [isHoldingBrand, setIsHoldingBrand] = useState<boolean>(false);

  // Backend Hidden Spots Configurator, NFC Link Creator & Analytics Panel state
  const [adminTab, setAdminTab] = useState<'analytics' | 'spots' | 'links' | 'viewer' | 'manual'>('links');
  const [showKeychainLinkCreator, setShowKeychainLinkCreator] = useState<boolean>(false);
  const [copiedCardLinkId, setCopiedCardLinkId] = useState<string>('');
  const [analyticsRefreshSignal, setAnalyticsRefreshSignal] = useState<number>(0);
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const lastTrackedScanRef = useRef<string>('');
  const [isConfiguratorSession, setIsConfiguratorSession] = useState<boolean>(
    initialBoot.initialIsConfiguratorSession
  );
  const [copiedShortcut, setCopiedShortcut] = useState<boolean>(false);

  const [spotCapsuleId, setSpotCapsuleId] = useState<string>(initialBoot.initialActiveTagId);
  const [confirmDeleteSpotId, setConfirmDeleteSpotId] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<BackendHealthStatus | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [cloudSyncNotice, setCloudSyncNotice] = useState<string>('');

  const getVisitorId = () => {
    try {
      const existing = localStorage.getItem('anida_visitor_id');
      if (existing) return existing;
      const fresh = `vis-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('anida_visitor_id', fresh);
      return fresh;
    } catch {
      return 'vis-session';
    }
  };

  const trackAnalyticsEvent = (
    type: AnalyticsEventType,
    capsuleId: string,
    spotId?: string,
    memoryId?: string
  ) => {
    fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type,
        capsuleId,
        spotId,
        memoryId,
        visitorId: getVisitorId(),
        clientTz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    })
      .then(() => setAnalyticsRefreshSignal((n) => n + 1))
      .catch(() => {
        // silent telemetry for tourism studies
      });
  };

  const handleOpenMemory = (globalIdx: number, memId: string) => {
    trackAnalyticsEvent('memory_click', capsule?.id || '', undefined, memId);
    setSelectedStoryIndex(globalIdx);
  };

  // Refresh capsules and curated hidden spots from backend in background (never blocks initial render)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRincon = params.get('rincon');
    const isCheckinParam =
      params.get('checkin') === '1' ||
      params.get('visita') === 'qr';

    if (isCheckinParam && !urlRincon) {
      const timer = window.setTimeout(() => setCheckinWelcomeMessage(''), 7000);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const urlLugar = params.get('lugar');
    const urlRincon = params.get('rincon');
    const urlGuia = params.get('guia');
    const isConfiguratorParam =
      params.get('configurador') === '1' ||
      params.get('modo') === 'editor' ||
      params.get('owner') === '1';
    const isPortalParam =
      params.get('portal') === '1' ||
      params.get('admin') === '1' ||
      params.get('dueno') === '1';
    const isCheckinParam =
      params.get('checkin') === '1' ||
      params.get('visita') === 'qr';

    const applyLoadedData = (
      loadedCapsules: MagnetCapsule[],
      loadedSpots: HiddenSpot[]
    ) => {
      if (cancelled) return;
      saveLocalCapsules(loadedCapsules);
      saveLocalSpots(loadedSpots);
      setCapsules(loadedCapsules);
      setHiddenSpots(loadedSpots);

      const matchedSpot = urlRincon
        ? loadedSpots.find((s) => s.id === urlRincon)
        : undefined;
      const targetCapsuleId =
        urlLugar || urlGuia || (matchedSpot && !urlLugar && !urlGuia ? matchedSpot.capsuleId : null);

      setActiveTagId((currentId) => {
        const found =
          (targetCapsuleId ? loadedCapsules.find((c) => c.id === targetCapsuleId) : null) ||
          loadedCapsules.find((c) => c.id === currentId) ||
          loadedCapsules[0];
        if (found) {
          setCapsule(found);
          setSpotCapsuleId(found.id);
          return found.id;
        }
        return currentId;
      });

      if (matchedSpot) {
        setActiveMiniSiteSpot((prev) => {
          if (prev && prev.id === matchedSpot.id) {
            return matchedSpot;
          }
          if (!initialBoot.initialMiniSiteSpot) {
            if (isPortalParam) {
              setActiveMiniSiteMode('owner');
              setActiveMiniSiteCanManage(true);
              setActiveMiniSiteIsCheckin(false);
            } else {
              setActiveMiniSiteMode('public');
              setActiveMiniSiteCanManage(false);
              setActiveMiniSiteIsCheckin(isCheckinParam);
              if (!urlLugar && !isConfiguratorParam) {
                setIsWalkinGuideSession(true);
                setActiveView('guide');
              }
            }
            return matchedSpot;
          }
          return prev;
        });
      }
    };

    const loadData = async () => {
      const { health, capsules: apiCaps, hiddenSpots: apiSpots } =
        await fetchBootstrapData();
      if (cancelled) return;
      setBackendHealth(health);

      const hasCloudDb = health.ok && health.dbBound;
      if (hasCloudDb && Array.isArray(apiCaps) && Array.isArray(apiSpots)) {
        const safeCaps = apiCaps.length > 0 ? apiCaps : loadLocalCapsules();
        const safeSpots = apiSpots.length > 0 ? apiSpots : loadLocalSpots();
        const needsSync = hasPendingLocalSync(safeCaps, safeSpots);
        const merged = mergeUnsyncedLocalWithServer(safeCaps, safeSpots);
        applyLoadedData(merged.capsules, merged.spots);

        // Only push genuinely unsynced local-only items in the background (0 requests for normal visitors)
        if (needsSync) {
          syncLocalDataToCloud(safeCaps, safeSpots).then((synced) => {
            if (cancelled) return;
            if (synced.errors.length > 0) {
              setCloudSyncNotice(`Error al sincronizar con D1: ${synced.errors[0]}`);
            } else if (synced.pushedSpots > 0 || synced.pushedCapsules > 0) {
              applyLoadedData(synced.capsules, synced.spots);
              setCloudSyncNotice(
                `Se sincronizaron ${synced.pushedCapsules} sitio(s) y ${synced.pushedSpots} rincón(es) locales a la base de datos compartida.`
              );
            }
          });
        }
      } else {
        const localCaps = loadLocalCapsules();
        const localSpots = loadLocalSpots();
        const capMap = new Map<string, MagnetCapsule>();
        for (const c of DEFAULT_CAPSULES) capMap.set(c.id, c);
        for (const c of localCaps) capMap.set(c.id, c);
        if (Array.isArray(apiCaps)) {
          for (const c of apiCaps) {
            if (c?.id) capMap.set(c.id, c);
          }
        }
        const loadedCapsules = Array.from(capMap.values());

        const spotMap = new Map<string, HiddenSpot>();
        for (const s of DEFAULT_HIDDEN_SPOTS) spotMap.set(s.id, s);
        for (const s of localSpots) spotMap.set(s.id, s);
        if (Array.isArray(apiSpots)) {
          for (const s of apiSpots) {
            if (s?.id) spotMap.set(s.id, s);
          }
        }
        const loadedSpots = Array.from(spotMap.values());

        applyLoadedData(
          loadedCapsules.length > 0 ? loadedCapsules : DEFAULT_CAPSULES,
          loadedSpots.length > 0 ? loadedSpots : DEFAULT_HIDDEN_SPOTS
        );
      }
    };

    loadData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!capsule?.id) return;
    try {
      const raw = localStorage.getItem(`anida_unlocked_spots:${capsule.id}`);
      const parsed = raw ? JSON.parse(raw) : [];
      const localIds = Array.isArray(parsed)
        ? parsed.filter((x) => typeof x === 'string')
        : [];
      const profileIds = Array.isArray(visitorProfile?.visitedSpotIds)
        ? visitorProfile.visitedSpotIds
        : [];
      const merged = Array.from(new Set([...localIds, ...profileIds]));
      if (merged.length > localIds.length) {
        localStorage.setItem(`anida_unlocked_spots:${capsule.id}`, JSON.stringify(merged));
      }
      setUnlockedSpotIds(merged);
    } catch {
      setUnlockedSpotIds([]);
    }
    try {
      const savedNext = localStorage.getItem(`anida_next_spot:${capsule.id}`);
      setChosenNextSpotId(savedNext || null);
    } catch {
      setChosenNextSpotId(null);
    }
  }, [capsule?.id, visitorProfile?.visitorId]);

  const handleChooseNextSpot = (spotId: string) => {
    if (!capsule?.id) return;
    setChosenNextSpotId((prev) => {
      const next = prev === spotId ? null : spotId;
      try {
        if (next) {
          localStorage.setItem(`anida_next_spot:${capsule.id}`, next);
        } else {
          localStorage.removeItem(`anida_next_spot:${capsule.id}`);
        }
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  };

  // Sync active capsule fields
  useEffect(() => {
    const found = capsules.find((c) => c.id === activeTagId);
    if (found) {
      setCapsule(found);
      setSelectedStoryIndex(null);
      setSlideIndex(0);
      setIsSlideshowPlaying(false);
      setFocusedSpotId(null);
      setOrientationFilter('all');
      setUploadedPreviewUrl(found.coverImage);
      setUploadedMediaType('image');
      setUploadedOrientation('landscape');
      setUploadedFeatured(false);
      setUploadedFileName('');
      setUploadError('');
      setNewGps(null);
      setNewLocationLabel(found.locationName);
      setNewDayLabel(`Día ${found.memories.length + 1}`);
      setSpotCapsuleId(found.id);
      if (lastTrackedScanRef.current !== found.id) {
        lastTrackedScanRef.current = found.id;
        const currentParams = new URLSearchParams(window.location.search);
        const isOwnerDirectAccess =
          isConfiguratorSession ||
          currentParams.get('configurador') === '1' ||
          currentParams.get('modo') === 'editor' ||
          currentParams.get('owner') === '1';

        if (isOwnerDirectAccess) {
          // Direct shortcut access to the configurator. Does NOT count as a physical NFC scan!
          trackAnalyticsEvent('owner_config', found.id);
        } else if (currentParams.get('checkin') === '1' || currentParams.get('visita') === 'qr') {
          trackAnalyticsEvent('magnet_checkin', found.id);
        } else {
          trackAnalyticsEvent('nfc_scan', found.id);
        }
      }
    }
  }, [activeTagId, capsules, isConfiguratorSession]);

  // Auto-advance slideshow
  useEffect(() => {
    if (
      galleryLayout !== 'slideshow' ||
      !isSlideshowPlaying ||
      !capsule ||
      capsule.memories.length <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % capsule.memories.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [galleryLayout, isSlideshowPlaying, capsule]);

  // Keyboard navigation in lightbox and slideshow
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!capsule) return;
      if (selectedStoryIndex !== null) {
        if (e.key === 'Escape') {
          setSelectedStoryIndex(null);
        } else if (e.key === 'ArrowRight') {
          setSelectedStoryIndex((prev) =>
            prev !== null ? (prev + 1) % capsule.memories.length : 0
          );
        } else if (e.key === 'ArrowLeft') {
          setSelectedStoryIndex((prev) =>
            prev !== null
              ? (prev - 1 + capsule.memories.length) % capsule.memories.length
              : 0
          );
        }
      } else if (activeView === 'home' && galleryLayout === 'slideshow') {
        if (e.key === 'ArrowRight') {
          setSlideIndex((prev) => (prev + 1) % Math.max(1, capsule.memories.length));
        } else if (e.key === 'ArrowLeft') {
          setSlideIndex((prev) =>
            (prev - 1 + Math.max(1, capsule.memories.length)) %
            Math.max(1, capsule.memories.length)
          );
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedStoryIndex, activeView, galleryLayout, capsule]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
    };
  }, []);

  const startBrandHold = () => {
    setIsHoldingBrand(true);
    holdTimerRef.current = window.setTimeout(() => {
      setIsHoldingBrand(false);
      setShowPasswordModal(true);
    }, 1200);
  };

  const cancelBrandHold = () => {
    setIsHoldingBrand(false);
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const handleVerifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === 'ANIDA2026') {
      setShowPasswordModal(false);
      setShowPrototypePanel(true);
      setPasswordInput('');
      setPasswordError(false);
    } else {
      setPasswordError(true);
    }
  };

  const persistCapsule = async (updatedCap: MagnetCapsule) => {
    upsertLocalCapsule(updatedCap);
    const res = await fetchApiJson('/api/capsules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedCap),
    });
    if (!res) {
      markLocalDirty();
    }
  };

  const buildSlug = (name: string) =>
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'mi-lugar';

  // Compress uploaded image safely so mixed-ratio uploads persist fast
  const readImageAsOptimizedDataUrl = (
    file: File,
    callback: (dataUrl: string, orientation: MediaOrientation) => void
  ) => {
    setExtractedExifNotice('');
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      
      // Attempt to extract EXIF metadata (GPS, Date/Time) via ExifReader
      try {
        const buffer = await file.arrayBuffer();
        const tags = ExifReader.load(buffer);
        let extractedLat: number | null = null;
        let extractedLng: number | null = null;
        let extractedDateStr = '';

        if (tags.GPSLatitude && tags.GPSLongitude) {
          const latVal = Number(tags.GPSLatitude.description);
          const lngVal = Number(tags.GPSLongitude.description);
          if (Number.isFinite(latVal) && Number.isFinite(lngVal)) {
            extractedLat = latVal;
            extractedLng = lngVal;
          }
        }

        const dateTimeTag = tags.DateTimeOriginal || tags.DateTime || tags.DateTimeDigitized;
        if (dateTimeTag && dateTimeTag.description) {
          // EXIF date format usually "YYYY:MM:DD HH:MM:SS"
          const cleanDate = dateTimeTag.description.trim();
          const parts = cleanDate.split(/[:\s]/);
          if (parts.length >= 3) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10) - 1;
            const d = parseInt(parts[2], 10);
            const h = parts[3] ? parseInt(parts[3], 10) : 0;
            const min = parts[4] ? parseInt(parts[4], 10) : 0;
            const parsedDate = new Date(y, m, d, h, min);
            if (!Number.isNaN(parsedDate.getTime())) {
              extractedDateStr = parsedDate.toLocaleDateString('es-CL', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              });
            }
          }
        }

        if (extractedLat !== null && extractedLng !== null) {
          setNewGps({ lat: extractedLat, lng: extractedLng });
          setExtractedExifNotice(
            `EXIF detectado: GPS (${extractedLat.toFixed(3)}, ${extractedLng.toFixed(3)}) ${
              extractedDateStr ? `· Fecha: ${extractedDateStr}` : ''
            }`
          );
        } else if (extractedDateStr) {
          setExtractedExifNotice(`EXIF detectado: Fecha ${extractedDateStr}`);
        }
      } catch {
        // EXIF optional parsing failure fallback
      }

      const img = new Image();
      img.onload = () => {
        const orientation = classifyRatio(img.naturalWidth, img.naturalHeight);
        const maxEdge = 1400;
        const scale = Math.min(
          1,
          maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        if (scale < 1 || file.size > 450000) {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.naturalWidth * scale);
          canvas.height = Math.round(img.naturalHeight * scale);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            callback(canvas.toDataURL('image/jpeg', 0.85), orientation);
            return;
          }
        }
        callback(reader.result as string, orientation);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSpotSavedFromConfigurator = (savedSpot: HiddenSpot, isUpdate: boolean) => {
    setHiddenSpots((prev) => {
      const exists = prev.some((s) => s.id === savedSpot.id);
      const next = exists || isUpdate
        ? prev.map((s) => (s.id === savedSpot.id ? savedSpot : s))
        : [...prev, savedSpot];
      if (!exists && isUpdate) {
        next.push(savedSpot);
      }
      saveLocalSpots(next);
      return next;
    });
    setAnalyticsRefreshSignal((n) => n + 1);
  };

  const handleSpotDeletedFromConfigurator = (spotId: string) => {
    setHiddenSpots((prev) => {
      const next = prev.filter((s) => s.id !== spotId);
      saveLocalSpots(next);
      return next;
    });
    setConfirmDeleteSpotId((prev) => (prev === spotId ? null : prev));
    setFocusedSpotId((prev) => (prev === spotId ? null : prev));
    setAnalyticsRefreshSignal((n) => n + 1);
  };

  const handleDeleteHiddenSpotFromApp = async (spotId: string) => {
    await fetchApiJson(`/api/hidden-spots/${encodeURIComponent(spotId)}`, {
      method: 'DELETE',
    });
    deleteLocalSpot(spotId);
    setHiddenSpots((prev) => {
      const next = prev.filter((s) => s.id !== spotId);
      saveLocalSpots(next);
      return next;
    });
    setConfirmDeleteSpotId((prev) => (prev === spotId ? null : prev));
    setFocusedSpotId((prev) => (prev === spotId ? null : prev));
    setAnalyticsRefreshSignal((n) => n + 1);
  };

  const handleStartMemoryAtSpot = (spot: HiddenSpot) => {
    if (!capsule) return;
    setActiveSpotId(spot.id);
    trackAnalyticsEvent('spot_view', capsule.id, spot.id);
    setNewLocationLabel(spot.name);
    setNewGps(spot.gps);
    setNewCaption(`Descubriendo ${spot.name}`);
    setNewDayLabel(`Día ${capsule.memories.length + 1}`);
    setUploadedPreviewUrl(spot.imageUrl || capsule.coverImage);
    setUploadedMediaType('image');
    setUploadedFileName('');
    setUploadError('');
    setShowUploadModal(true);
  };

  const handleCopyConfiguratorShortcut = async () => {
    if (!capsule) return;
    const shortcutUrl = `${window.location.origin}/?lugar=${encodeURIComponent(
      capsule.id
    )}&configurador=1`;
    try {
      await navigator.clipboard.writeText(shortcutUrl);
      setCopiedShortcut(true);
      setTimeout(() => setCopiedShortcut(false), 3000);
    } catch {
      // fallback
    }
  };

  const handleCapsuleCreatedFromCreator = (newCap: MagnetCapsule) => {
    setCapsules((prev) => {
      const next = [...prev, newCap];
      saveLocalCapsules(next);
      return next;
    });
    setAnalyticsRefreshSignal((n) => n + 1);
  };

  const handleCapsuleDeletedFromCreator = (deletedId: string) => {
    deleteLocalCapsule(deletedId);
    setCapsules((prev) => {
      const next = prev.filter((c) => c.id !== deletedId);
      saveLocalCapsules(next);
      if (activeTagId === deletedId && next.length > 0) {
        setActiveTagId(next[0].id);
        setCapsule(next[0]);
      }
      return next;
    });
    setAnalyticsRefreshSignal((n) => n + 1);
  };

  const handleOpenCapsuleFromCreator = (targetId: string) => {
    setActiveTagId(targetId);
    setActiveView('home');
    setShowKeychainLinkCreator(false);
    trackAnalyticsEvent('album_view', targetId);
  };

  const handleCopyCardNfcLink = async (capId: string) => {
    const savedBase = (() => {
      try {
        return localStorage.getItem('anida_nfc_base_url') || window.location.origin;
      } catch {
        return window.location.origin;
      }
    })();
    const url = `${savedBase.replace(/\/+$/, '')}/?lugar=${encodeURIComponent(capId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCardLinkId(capId);
      window.setTimeout(() => {
        setCopiedCardLinkId((prev) => (prev === capId ? '' : prev));
      }, 2200);
    } catch {
      // ignore clipboard restriction
    }
  };

  const openRegularUploadModal = () => {
    if (!capsule) return;
    setActiveSpotId(null);
    setNewGps(null);
    setNewLocationLabel('');
    setNewCaption('');
    setNewDayLabel(`Día ${capsule.memories.length + 1}`);
    setUploadedPreviewUrl('');
    setUploadedMediaType('image');
    setUploadedFileName('');
    setUploadError('');
    setShowUploadModal(true);
  };

  const openEditPlaceModal = () => {
    if (!capsule) return;
    setEditPlaceName(capsule.locationName);
    setEditTitle(capsule.title);
    setEditGeography(capsule.infographic.fullGeography);
    setEditSummary(capsule.infographic.summary);
    setEditCover(capsule.coverImage);
    setEditSpotifyUrl(capsule.spotifyUrl || '');
    setEditOwnerName(capsule.ownerName || '');
    setEditOwnerPhone(capsule.ownerPhone || '');
    setEditOwnerEmail(capsule.ownerEmail || '');
    setEditOwnerWebsite(capsule.ownerWebsite || '');
    setShowEditPlaceModal(true);
  };

  const handleSaveEditedPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsule) return;
    const updated: MagnetCapsule = {
      ...capsule,
      locationName: editPlaceName.trim() || capsule.locationName,
      title: editTitle.trim() || capsule.title,
      coverImage: editCover || capsule.coverImage,
      spotifyUrl: editSpotifyUrl.trim() || undefined,
      ownerName: editOwnerName.trim() || undefined,
      ownerPhone: editOwnerPhone.trim() || undefined,
      ownerEmail: editOwnerEmail.trim() || undefined,
      ownerWebsite: editOwnerWebsite.trim() || undefined,
      infographic: {
        ...capsule.infographic,
        fullGeography: editGeography.trim() || capsule.infographic.fullGeography,
        summary: editSummary.trim() || capsule.infographic.summary,
      },
    };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    await persistCapsule(updated);
    setShowEditPlaceModal(false);
  };

  // Upload media picker (auto-detects exact horizontal/vertical/square aspect ratio!)
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !capsule) return;
    setUploadError('');

    const isVideo = file.type.startsWith('video/');
    if (isVideo) {
      const objectUrl = URL.createObjectURL(file);
      const videoEl = document.createElement('video');
      videoEl.preload = 'metadata';
      videoEl.onloadedmetadata = () => {
        if (videoEl.duration > MAX_VIDEO_SECONDS + 0.5) {
          setUploadError(`El video debe durar máximo ${MAX_VIDEO_SECONDS} segundos.`);
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setUploadedMediaType('video');
        setUploadedOrientation(
          classifyRatio(videoEl.videoWidth, videoEl.videoHeight)
        );
        setUploadedPreviewUrl(objectUrl);
        setUploadedFileName(file.name);
        if (!newCaption.trim()) {
          setNewCaption(`Video en ${capsule.locationName}`);
        }
      };
      videoEl.src = objectUrl;
    } else {
      readImageAsOptimizedDataUrl(file, (dataUrl, detected) => {
        setUploadedMediaType('image');
        setUploadedOrientation(detected);
        setUploadedPreviewUrl(dataUrl);
        setUploadedFileName(file.name);
        if (!newCaption.trim()) {
          setNewCaption(`Recuerdo en ${capsule.locationName}`);
        }
      });
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsule || !newCaption.trim()) return;
    const capMaxPhotos = capsule.maxPhotos ?? DEFAULT_MAX_PHOTOS;
    const capMaxVideos = capsule.maxVideos ?? DEFAULT_MAX_VIDEOS;
    const currentPhotos = capsule.memories.filter((m) => m.type === 'image').length;
    const currentVideos = capsule.memories.filter((m) => m.type === 'video').length;

    if (uploadedMediaType === 'video' && currentVideos >= capMaxVideos) {
      setUploadError(
        `Este lugar alcanzó el máximo de ${capMaxVideos} videos de hasta ${MAX_VIDEO_SECONDS}s.`
      );
      return;
    }
    if (uploadedMediaType === 'image' && currentPhotos >= capMaxPhotos) {
      setUploadError(`Este lugar alcanzó el máximo de ${capMaxPhotos} fotografías.`);
      return;
    }

    const angle = (capsule.memories.length * 60 * Math.PI) / 180;
    const offset = capsule.memories.length > 0 ? 0.004 : 0;
    const baseLat = capsule.infographic?.latitude || -34.39;
    const baseLng = capsule.infographic?.longitude || -72.01;

    const newMem: MemoryItem = {
      id: 'mem-' + Date.now(),
      type: uploadedMediaType,
      orientation: uploadedOrientation,
      featured: uploadedFeatured,
      url: uploadedPreviewUrl || capsule.coverImage,
      caption: newCaption.trim(),
      author:
        capsule.mode === 'evento'
          ? newAuthor.trim() || 'Integrante'
          : undefined,
      date: new Date().toLocaleDateString('es-CL', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      timestamp: new Date().toISOString(),
      dayLabel: newDayLabel.trim() || `Día ${capsule.memories.length + 1}`,
      location: newLocationLabel.trim() || capsule.locationName,
      duration: uploadedMediaType === 'video' ? '15s' : undefined,
      gps: newGps || {
        lat: Number((baseLat + Math.sin(angle) * offset).toFixed(6)),
        lng: Number((baseLng + Math.cos(angle) * offset).toFixed(6)),
      },
    };

    const updated: MagnetCapsule = {
      ...capsule,
      memories: [...capsule.memories, newMem],
    };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === capsule.id ? updated : c)));
    await persistCapsule(updated);
    trackAnalyticsEvent('memory_upload', capsule.id, activeSpotId || undefined);

    setActiveSpotId(null);
    setNewCaption('');
    setNewAuthor('');
    setNewDayLabel(`Día ${updated.memories.length + 1}`);
    setNewGps(null);
    setUploadedFileName('');
    setUploadedFeatured(false);
    setUploadError('');
    setShowUploadModal(false);
  };

  const handleDeleteMemory = async (memId: string) => {
    if (!capsule) return;
    const updated: MagnetCapsule = {
      ...capsule,
      memories: capsule.memories.filter((m) => m.id !== memId),
    };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === capsule.id ? updated : c)));
    await persistCapsule(updated);
    setSelectedStoryIndex(null);
  };

  const handleUpdateMemoryMeta = async (
    memId: string,
    patch: Partial<Pick<MemoryItem, 'orientation' | 'featured'>>
  ) => {
    if (!capsule) return;
    const updated: MagnetCapsule = {
      ...capsule,
      memories: capsule.memories.map((m) =>
        m.id === memId ? { ...m, ...patch } : m
      ),
    };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === capsule.id ? updated : c)));
    await persistCapsule(updated);
  };

  const handleReorderCustom = async (memId: string, direction: 'up' | 'down') => {
    if (!capsule) return;
    const list = [...capsule.memories];
    const idx = list.findIndex((m) => m.id === memId);
    if (idx < 0) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);
    const updated: MagnetCapsule = { ...capsule, memories: list };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === capsule.id ? updated : c)));
    await persistCapsule(updated);
  };

  const handleMoveMemoryPin = async (
    memId: string,
    gps: { lat: number; lng: number }
  ) => {
    if (!capsule) return;
    const updated: MagnetCapsule = {
      ...capsule,
      memories: capsule.memories.map((m) =>
        m.id === memId ? { ...m, gps } : m
      ),
    };
    setCapsule(updated);
    setCapsules((prev) => prev.map((c) => (c.id === capsule.id ? updated : c)));
    await persistCapsule(updated);
  };

  // Resolve effective orientation for any memory
  const getEffectiveOrientation = (mem: MemoryItem): MediaOrientation =>
    mem.orientation || detectedOrientations[mem.id] || 'landscape';

  const getMosaicGridClasses = (mem: MemoryItem, index: number): string => {
    const orient = getEffectiveOrientation(mem);
    if (mem.featured || (index === 0 && orient === 'landscape')) {
      return 'col-span-2 md:col-span-4 row-span-2 md:row-span-3';
    }
    if (orient === 'portrait') {
      return 'col-span-1 md:col-span-2 row-span-2 md:row-span-3';
    }
    if (orient === 'square') {
      return 'col-span-1 md:col-span-2 row-span-1 md:row-span-2';
    }
    return 'col-span-2 md:col-span-3 row-span-2';
  };

  const getNaturalAspectClass = (mem: MemoryItem): string => {
    const orient = getEffectiveOrientation(mem);
    if (orient === 'portrait') return 'aspect-[3/4]';
    if (orient === 'square') return 'aspect-square';
    return 'aspect-[4/3]';
  };

  const fallbackCenter = {
    lat: capsule?.infographic?.latitude || -34.39,
    lng: capsule?.infographic?.longitude || -72.01,
  };

  const orderedMemories = capsule
    ? sortMemoriesForStory(
        capsule.memories,
        storySortMode,
        fallbackCenter,
        funSeed
      )
    : [];

  const activeMemories = orderedMemories.filter((m) =>
    orientationFilter === 'all'
      ? true
      : getEffectiveOrientation(m) === orientationFilter
  );

  const maxPhotos = capsule?.maxPhotos ?? DEFAULT_MAX_PHOTOS;
  const maxVideos = capsule?.maxVideos ?? DEFAULT_MAX_VIDEOS;
  const photoCount = capsule
    ? capsule.memories.filter((m) => m.type === 'image').length
    : 0;
  const videoCount = capsule
    ? capsule.memories.filter((m) => m.type === 'video').length
    : 0;

  const capsuleSpots = capsule
    ? hiddenSpots.filter((s) => s.capsuleId === capsule.id)
    : [];

  const isEvento = capsule?.mode === 'evento';
  const accentBg = isEvento ? 'bg-indigo-600' : 'bg-[#7a5839]';
  const accentHover = isEvento ? 'hover:bg-indigo-700' : 'hover:bg-[#684a2f]';
  const accentText = isEvento ? 'text-indigo-700' : 'text-[#7a5839]';

  return (
    <div className="min-h-screen bg-[#7a5839] text-stone-900 flex flex-col items-center p-0 sm:p-4 md:p-6 selection:bg-[#4a3421] selection:text-white">
      {/* ===================================================================== */}
      {/* HIDDEN BACKEND PANEL: ROLES & CURATED HIDDEN SPOTS CONFIGURATOR       */}
      {/* ===================================================================== */}
      {showPrototypePanel && (
        <div className="w-full max-w-6xl bg-neutral-900 border border-neutral-800 sm:rounded-2xl p-4 md:p-5 mb-0 sm:mb-4 text-xs text-stone-100 space-y-4 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-800">
            <div className="flex flex-wrap items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-neutral-200">
                Panel Backend ANIDA · Vista de rol:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setAdminTab('links')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                    adminTab === 'links'
                      ? 'bg-amber-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Links NFC y Sitios</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('analytics')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                    adminTab === 'analytics'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Métricas y Rastreo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('spots')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                    adminTab === 'spots'
                      ? 'bg-teal-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Configurador de Rincones</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('viewer')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                    adminTab === 'viewer'
                      ? 'bg-teal-700 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 text-teal-400" />
                  <span>Visualizador (Soporte)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab('manual')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition inline-flex items-center gap-1.5 whitespace-nowrap ${
                    adminTab === 'manual'
                      ? 'bg-amber-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                  <span>Manual & Pitch CORFO</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pl-1 border-l border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setRole('propietario');
                    setActiveView('home');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                    role === 'propietario'
                      ? 'bg-amber-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  Dueño
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole('visitante');
                    setActiveView('home');
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition ${
                    role === 'visitante'
                      ? 'bg-amber-600 text-white'
                      : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                  }`}
                >
                  Visita
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPrototypePanel(false)}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium whitespace-nowrap"
            >
              Cerrar panel
            </button>
          </div>

          {/* Admin-only Shared Database & Cross-Account Sync Status */}
          {backendHealth && (
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2.5 text-[11px] ${
                backendHealth.ok && backendHealth.dbBound
                  ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
                  : 'bg-amber-950/70 border-amber-600/60 text-amber-200'
              }`}
            >
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <Database
                  className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
                    backendHealth.ok && backendHealth.dbBound
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                />
                <div className="space-y-0.5">
                  {backendHealth.ok && backendHealth.dbBound ? (
                    <p>
                      <strong className="text-white">
                        Base de datos compartida activa (
                        {backendHealth.backend === 'cloudflare-d1'
                          ? 'Cloudflare D1'
                          : 'Servidor Express'}
                        ):
                      </strong>{' '}
                      Todos los sitios, rincones y cambios se guardan en la nube y se ven en cualquier cuenta o dispositivo.
                    </p>
                  ) : backendHealth.dbBound && !backendHealth.ok ? (
                    <p>
                      <strong className="text-white">
                        Enlace D1 detectado, pero hubo un error de esquema/consulta:
                      </strong>{' '}
                      <span className="font-mono text-amber-300">
                        {backendHealth.d1Error || 'Error al consultar la base de datos D1.'}
                      </span>
                    </p>
                  ) : (
                    <p>
                      <strong className="text-white">
                        Modo local del navegador (sin base de datos D1 conectada):
                      </strong>{' '}
                      Los cambios actuales solo se ven en esta cuenta/navegador. En Cloudflare Pages ve a{' '}
                      <span className="font-mono text-amber-300">
                        Settings → Functions → D1 database bindings
                      </span>{' '}
                      y agrega la variable <span className="font-mono text-amber-300">DB</span> apuntando a tu base D1.
                    </p>
                  )}
                  {cloudSyncNotice && (
                    <p
                      className={`font-semibold ${
                        cloudSyncNotice.startsWith('Error') || cloudSyncNotice.startsWith('Aún')
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                      }`}
                    >
                      {cloudSyncNotice}
                    </p>
                  )}
                </div>
              </div>

              {backendHealth.ok && backendHealth.dbBound ? (
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={async () => {
                    setIsSyncingCloud(true);
                    setCloudSyncNotice('');
                    try {
                      const boot = await fetchBootstrapData();
                      setBackendHealth(boot.health);
                      if (!boot.health.ok || !boot.health.dbBound) {
                        setCloudSyncNotice(
                          `Error al conectar con D1: ${boot.health.d1Error || 'Base D1 no disponible.'}`
                        );
                        return;
                      }
                      const serverCaps = boot.capsules || [];
                      const serverSpots = boot.hiddenSpots || [];
                      const extra = await syncLocalDataToCloud(
                        serverCaps,
                        serverSpots,
                        capsules,
                        hiddenSpots,
                        { forcePushAll: true }
                      );
                      if (extra.capsules && extra.capsules.length > 0) {
                        setCapsules(extra.capsules);
                        saveLocalCapsules(extra.capsules);
                      }
                      if (extra.spots && extra.spots.length > 0) {
                        setHiddenSpots(extra.spots);
                        saveLocalSpots(extra.spots);
                      }
                      if (extra.errors.length > 0) {
                        setCloudSyncNotice(
                          `Error al guardar en D1 (${extra.pushedSpots} rincones, ${extra.pushedCapsules} sitios guardados): ${extra.errors[0]}`
                        );
                      } else {
                        setCloudSyncNotice(
                          `Sincronización completa: ${extra.pushedCapsules} sitio(s) y ${extra.pushedSpots} rincón(es) en la base compartida.`
                        );
                      }
                    } finally {
                      setIsSyncingCloud(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'Sincronizando...' : 'Sincronizar todo a la nube'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={async () => {
                    setIsSyncingCloud(true);
                    setCloudSyncNotice('');
                    try {
                      const h = await checkBackendHealth();
                      setBackendHealth(h);
                      if (h.ok && h.dbBound) {
                        setCloudSyncNotice('Conexión D1 detectada. Ya puedes presionar "Sincronizar todo a la nube".');
                      } else if (h.dbBound && h.d1Error) {
                        setCloudSyncNotice(`Error D1: ${h.d1Error}`);
                      } else {
                        setCloudSyncNotice('Aún no se detecta el enlace D1 en Cloudflare Pages (asegúrate de enlazar en Producción y re-desplegar).');
                      }
                    } finally {
                      setIsSyncingCloud(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-white font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'Verificando...' : 'Verificar conexión D1'}</span>
                </button>
              )}
            </div>
          )}

          {adminTab === 'links' ? (
            <NfcLinkCreator
              capsules={capsules}
              activeCapsuleId={capsule?.id}
              coverPresets={COVER_PRESETS}
              theme="dark"
              onCapsuleCreated={handleCapsuleCreatedFromCreator}
              onCapsuleDeleted={handleCapsuleDeletedFromCreator}
              onOpenCapsule={handleOpenCapsuleFromCreator}
            />
          ) : adminTab === 'analytics' ? (
            <AnalyticsDashboard
              capsules={capsules}
              refreshSignal={analyticsRefreshSignal}
            />
          ) : adminTab === 'spots' ? (
            <HiddenSpotsConfigurator
              capsules={capsules}
              hiddenSpots={hiddenSpots}
              selectedCapsuleId={spotCapsuleId}
              coverPresets={COVER_PRESETS}
              onChangeCapsuleId={setSpotCapsuleId}
              onSpotSaved={handleSpotSavedFromConfigurator}
              onSpotDeleted={handleSpotDeletedFromConfigurator}
              onOptimizeImage={(file, cb) =>
                readImageAsOptimizedDataUrl(file, (url) => cb(url))
              }
              cloudDbConnected={Boolean(backendHealth?.ok && backendHealth?.dbBound)}
            />
          ) : adminTab === 'viewer' ? (
            <SiteSupportViewer
              capsules={capsules}
              hiddenSpots={hiddenSpots}
              theme="dark"
              onOpenCapsule={handleOpenCapsuleFromCreator}
              onDeleteCapsule={handleCapsuleDeletedFromCreator}
              onUpdateCapsule={(updated) => {
                setCapsule((prev) => (prev?.id === updated.id ? updated : prev));
                setCapsules((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                persistCapsule(updated);
              }}
            />
          ) : (
            <AdminManualAndPitch theme="dark" />
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MAIN APPLICATION CANVAS (Full desktop presence, crisp editorial frame)*/}
      {/* ===================================================================== */}
      <div className="w-full max-w-6xl min-h-screen sm:min-h-[840px] sm:rounded-3xl bg-[#faf9f6] text-stone-900 shadow-2xl border border-[#5a3e26]/30 flex flex-col overflow-hidden">
        {/* TOP BAR CONTRACT: 3 clean zones (Brand — Nav Links — 1 Primary CTA) */}
        <header className="w-full bg-white border-b border-stone-200 px-4 md:px-8 h-16 flex items-center justify-between gap-4 md:gap-8 shrink-0">
          <button
            type="button"
            onPointerDown={startBrandHold}
            onPointerUp={cancelBrandHold}
            onPointerLeave={cancelBrandHold}
            onPointerCancel={cancelBrandHold}
            onDoubleClick={() => setShowPasswordModal(true)}
            className="relative flex items-center gap-2 shrink-0 cursor-pointer select-none py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 rounded group"
            title="ANIDA Recuerdos (Mantén presionado para panel de administración)"
          >
            <img
              src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
              alt="ANIDA Recuerdos - Conocer, Amar, Proteger"
              className="h-10 md:h-12 w-auto max-w-[190px] sm:max-w-[240px] object-contain transition-transform group-hover:scale-[1.02]"
            />
            {isHoldingBrand && (
              <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-amber-600 rounded-full animate-pulse" />
            )}
          </button>

          <nav className="flex items-center gap-4 md:gap-6 text-xs md:text-sm font-medium text-stone-600 overflow-x-auto">
            {!isWalkinGuideSession && capsule && (
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-950 py-1 ${
                  activeView === 'home' && galleryLayout !== 'spots'
                    ? 'text-[#6b4c31] font-bold underline decoration-[#7a5839] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                Álbum actual
              </button>
            )}
            {capsule && (
              <button
                type="button"
                onClick={() => setActiveView('guide')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-950 py-1 flex items-center gap-1.5 ${
                  activeView === 'guide'
                    ? 'text-teal-800 font-bold underline decoration-teal-700 decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-teal-700" />
                <span>Guía y Pasaporte</span>
              </button>
            )}
            {!isWalkinGuideSession && (
              <button
                type="button"
                onClick={() => setActiveView('keychain')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-stone-950 py-1 flex items-center gap-1.5 ${
                  activeView === 'keychain'
                    ? 'text-[#6b4c31] font-bold underline decoration-[#7a5839] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-stone-500" />
                <span>Mis Lugares ({capsules.length})</span>
              </button>
            )}
            <a
              href="https://anida-web.anida-pichilemu.workers.dev/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-stone-950 transition-colors py-1"
            >
              <span>ANIDA web</span>
              <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
            </a>
          </nav>

          <div className="shrink-0">
            {isWalkinGuideSession ? (
              <button
                type="button"
                onClick={() => setShowVisitorModal(true)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer ${
                  visitorProfile
                    ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    : 'bg-amber-600 hover:bg-amber-700 text-white'
                }`}
              >
                {visitorProfile ? (
                  <>
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>
                      {visitorProfile.visitorType === 'comprador_album'
                        ? `Mi Álbum · ${visitorProfile.name.split(' ')[0]}`
                        : `Mi Pasaporte · ${visitorProfile.name.split(' ')[0]}`}
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Registrar mi ruta</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveView('home');
                  setGalleryLayout('spots');
                  setIsSlideshowPlaying(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 min-h-[40px] ${
                  activeView === 'home' && galleryLayout === 'spots'
                    ? 'bg-teal-700 text-white'
                    : 'bg-stone-950 hover:bg-stone-800 text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5 text-amber-400" />
                <span>Rincones ocultos</span>
              </button>
            )}
          </div>
        </header>

        {checkinWelcomeMessage && (
          <div className="bg-gradient-to-r from-amber-600 to-amber-700 text-white px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-3 shadow-md animate-fadeIn">
            <div className="max-w-5xl mx-auto w-full flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
              <span>{checkinWelcomeMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setCheckinWelcomeMessage('')}
              className="text-amber-100 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* VIEW 2: DYNAMIC MIXED-ORIENTATION GALLERY HOME                      */}
        {/* ------------------------------------------------------------------- */}
        {activeView === 'home' && capsule && (
          <main className="flex-1 flex flex-col animate-fadeIn">
            {/* Editorial Place Header */}
            <section className="bg-white border-b border-stone-200 px-4 md:px-8 py-6 md:py-7">
              <div className="max-w-5xl mx-auto flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#7a5839] bg-[#7a5839]/10 px-2.5 py-0.5 rounded-lg border border-[#7a5839]/20">
                      <MapPin className="w-3.5 h-3.5 text-[#7a5839]" />
                      {capsule.locationName}
                    </span>
                    <span aria-hidden="true" className="text-stone-300">·</span>
                    <span className="font-mono text-stone-600">
                      {photoCount}/{maxPhotos} fotos · {videoCount}/{maxVideos} videos
                    </span>
                    <span aria-hidden="true" className="text-stone-300">·</span>
                    <button
                      type="button"
                      onClick={() => setShowPlaceInfoModal(true)}
                      className="font-semibold text-[#7a5839] hover:text-[#583d25] hover:underline inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Historia del lugar</span>
                    </button>
                  </div>

                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-tight text-[#68492e]">
                    {capsule.title}
                  </h1>

                  <p className="text-sm text-stone-600 leading-relaxed line-clamp-2">
                    {capsule.infographic.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  {capsule.spotifyUrl && sanitizeHttpUrl(capsule.spotifyUrl) && (
                    <button
                      type="button"
                      onClick={() => setShowSpotifyPlayer((v) => !v)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap ${
                        showSpotifyPlayer
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>{showSpotifyPlayer ? 'Ocultar música' : 'Soundtrack'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      trackAnalyticsEvent('story_share', capsule.id);
                      setShowShareModal(true);
                    }}
                    className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-900 text-xs font-semibold transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#7a5839]" />
                    <span>Compartir</span>
                  </button>
                  {role === 'propietario' && (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyConfiguratorShortcut}
                        className="px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
                        title="Acceso directo para configurar tus recuerdos sin escanear el chip físico"
                      >
                        <Link2 className="w-3.5 h-3.5 text-stone-500" />
                        <span>{copiedShortcut ? '¡Acceso copiado!' : 'Acceso al configurador'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={openEditPlaceModal}
                        className="px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editar sitio</span>
                      </button>
                      <button
                        type="button"
                        onClick={openRegularUploadModal}
                        className={`px-5 py-2.5 rounded-xl ${accentBg} ${accentHover} text-white text-xs font-bold shadow-sm transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap`}
                      >
                        <Plus className="w-4 h-4" />
                        <span>Subir recuerdo</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {showSpotifyPlayer && capsule.spotifyUrl && sanitizeHttpUrl(capsule.spotifyUrl) && (
                <div className="max-w-5xl mx-auto mt-4 bg-stone-950 rounded-2xl p-3 text-white flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 px-1">
                    <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1.5">
                      <Music className="w-3.5 h-3.5" />
                      <span>Banda sonora de {capsule.title}</span>
                    </span>
                    <a
                      href={sanitizeHttpUrl(capsule.spotifyUrl)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-stone-300 hover:text-white inline-flex items-center gap-1"
                    >
                      <span>Abrir en Spotify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {parseSpotifyEmbedUrl(capsule.spotifyUrl) ? (
                    <iframe
                      title={`Spotify ${capsule.title}`}
                      src={parseSpotifyEmbedUrl(capsule.spotifyUrl)!}
                      width="100%"
                      height="80"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                      className="rounded-xl border-0"
                    />
                  ) : null}
                </div>
              )}

              {/* Dynamic View Mode & Format Filter Bar */}
              <div className="max-w-5xl mx-auto mt-6 pt-5 border-t border-stone-100 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                  {/* 4 Gallery & Timeline Modes */}
                  <div className="inline-flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200 self-start overflow-x-auto max-w-full">
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryLayout('mosaic');
                        setIsSlideshowPlaying(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] whitespace-nowrap ${
                        galleryLayout === 'mosaic'
                          ? 'bg-white text-stone-950 shadow-sm'
                          : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Mosaico</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryLayout('masonry');
                        setIsSlideshowPlaying(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] whitespace-nowrap ${
                        galleryLayout === 'masonry'
                          ? 'bg-white text-stone-950 shadow-sm'
                          : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      <Columns className="w-3.5 h-3.5" />
                      <span>Formato original</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryLayout('slideshow');
                        setSlideIndex(0);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] whitespace-nowrap ${
                        galleryLayout === 'slideshow'
                          ? 'bg-white text-stone-950 shadow-sm'
                          : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      <MonitorPlay className="w-3.5 h-3.5" />
                      <span>Presentación</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryLayout('map');
                        setIsSlideshowPlaying(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] whitespace-nowrap ${
                        galleryLayout === 'map'
                          ? 'bg-white text-stone-950 shadow-sm'
                          : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5 text-amber-600" />
                      <span>Mapa e Historia</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGalleryLayout('spots');
                        setIsSlideshowPlaying(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 min-h-[36px] whitespace-nowrap ${
                        galleryLayout === 'spots'
                          ? 'bg-white text-stone-950 shadow-sm'
                          : 'text-stone-600 hover:text-stone-950'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5 text-teal-700" />
                      <span>Rincones ocultos ({capsuleSpots.length})</span>
                    </button>
                  </div>

                  {/* Format Filter (Mosaic & Original Aspect) */}
                  {(galleryLayout === 'mosaic' || galleryLayout === 'masonry') &&
                    capsule.memories.length > 1 && (
                      <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
                        {(
                          [
                            ['all', 'Todos'],
                            ['landscape', 'Horizontales'],
                            ['portrait', 'Verticales'],
                            ['square', 'Cuadradas'],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setOrientationFilter(key)}
                            className={`px-3 py-1.5 rounded-lg font-medium transition whitespace-nowrap min-h-[34px] ${
                              orientationFilter === key
                                ? 'bg-stone-900 text-white'
                                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                </div>

                {/* Compact Story Order Bar when browsing Gallery or Slideshow */}
                {galleryLayout !== 'map' &&
                  galleryLayout !== 'spots' &&
                  capsule.memories.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs pt-1">
                      <span className="text-stone-500 font-medium inline-flex items-center gap-1 mr-1">
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        <span>Orden:</span>
                      </span>
                      {(
                        [
                          ['chronological', 'Por día', Calendar],
                          ['geographic', 'Ruta geográfica', Compass],
                          ['fun', 'Divertido', Sparkles],
                          ['custom', 'Mi orden', ListOrdered],
                        ] as const
                      ).map(([key, label, Icon]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setStorySortMode(key)}
                          className={`px-2.5 py-1 rounded-lg font-medium transition inline-flex items-center gap-1 min-h-[30px] ${
                            storySortMode === key
                              ? 'bg-amber-100 text-amber-900 font-semibold'
                              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{label}</span>
                        </button>
                      ))}
                      {storySortMode === 'fun' && (
                        <button
                          type="button"
                          onClick={() => setFunSeed((s) => s + 1)}
                          className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 font-medium inline-flex items-center gap-1 min-h-[30px]"
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Mezclar</span>
                        </button>
                      )}
                    </div>
                  )}
              </div>
            </section>

            {/* Gallery / Map / Hidden Spots Mini-Guide Body */}
            <div className="flex-1 p-4 md:p-8 max-w-5xl mx-auto w-full">
              {galleryLayout === 'spots' ? (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white border border-stone-200 rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="space-y-1 max-w-2xl">
                      <span className="text-xs font-semibold text-teal-700 inline-flex items-center gap-1.5">
                        <Compass className="w-3.5 h-3.5" /> Mini guía local de {capsule.locationName}
                      </span>
                      <h2 className="text-xl md:text-2xl font-extrabold text-stone-950 tracking-tight">
                        Rincones ocultos para descubrir y fotografiar
                      </h2>
                      <p className="text-xs md:text-sm text-stone-600 leading-relaxed">
                        Lugares poco concurridos del sector curados especialmente para inspirar tus próximos recuerdos en el mapa.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFocusedSpotId(null);
                        setGalleryLayout('map');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold transition inline-flex items-center gap-1.5 shrink-0 min-h-[42px] self-start md:self-auto"
                    >
                      <MapIcon className="w-4 h-4 text-amber-400" />
                      <span>Ver todos en el mapa</span>
                    </button>
                  </div>

                  {capsuleSpots.length === 0 ? (
                    <div className="bg-white border border-dashed border-stone-300 rounded-3xl p-10 text-center space-y-2">
                      <Compass className="w-9 h-9 text-stone-400 mx-auto" />
                      <h3 className="text-sm font-bold text-stone-900">
                        Pronto habrá nuevos rincones sugeridos en {capsule.locationName}
                      </h3>
                      <p className="text-xs text-stone-500 max-w-md mx-auto">
                        Mientras tanto, puedes subir tus propios hallazgos y marcarlos directamente en Mapa e Historia.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {capsuleSpots.map((spot) => (
                        <article
                          key={spot.id}
                          className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col justify-between hover:shadow-md transition"
                        >
                          <div>
                            <div className="relative aspect-[16/10] bg-stone-900 overflow-hidden">
                              <SafeImage
                                src={spot.imageUrl}
                                alt={spot.name}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-4 text-white">
                                <span className="text-[11px] font-semibold text-teal-300">
                                  {spot.category}
                                </span>
                                <h3 className="text-base font-extrabold leading-snug mt-0.5">
                                  {spot.name}
                                </h3>
                              </div>
                            </div>

                            <div className="p-4 space-y-2.5 text-xs">
                              <p className="text-stone-700 leading-relaxed">
                                {spot.description}
                              </p>

                              {spot.photoTip && (
                                <div className="bg-amber-50/70 border border-amber-200/70 rounded-xl p-2.5 text-stone-800 flex items-start gap-2">
                                  <Camera className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                                  <span>{spot.photoTip}</span>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-500 pt-1">
                                {spot.bestTime && (
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-stone-400" />
                                    {spot.bestTime}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <MapPin className="w-3 h-3 text-stone-400" />
                                  {spot.gps.lat.toFixed(3)}, {spot.gps.lng.toFixed(3)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="px-4 pb-4 pt-2 flex flex-wrap items-center gap-2 border-t border-stone-100">
                            <button
                              type="button"
                              onClick={() => {
                                trackAnalyticsEvent('spot_view', capsule.id, spot.id);
                                setFocusedSpotId(spot.id);
                                setGalleryLayout('map');
                              }}
                              className="px-2.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition flex items-center justify-center gap-1 min-h-[38px]"
                            >
                              <MapPin className="w-3.5 h-3.5 text-teal-700" />
                              <span>Ubicar</span>
                            </button>
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${spot.gps.lat},${spot.gps.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 text-xs font-semibold transition inline-flex items-center justify-center gap-1 min-h-[38px]"
                              title="Cómo llegar en Google Maps"
                            >
                              <Navigation className="w-3.5 h-3.5 text-amber-600" />
                              <span>Cómo llegar</span>
                            </a>
                            <a
                              href={`https://waze.com/ul?ll=${spot.gps.lat},${spot.gps.lng}&navigate=yes`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-2 rounded-xl border border-cyan-200 bg-cyan-50/80 hover:bg-cyan-100 text-cyan-900 text-xs font-semibold transition inline-flex items-center justify-center gap-1 min-h-[38px]"
                              title="Navegar con Waze"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Waze</span>
                            </a>
                            {sanitizeHttpUrl(spot.tiktokUrl) && (
                              <a
                                href={sanitizeHttpUrl(spot.tiktokUrl)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-2 rounded-xl border border-stone-300 bg-stone-950 hover:bg-stone-800 text-white text-xs font-semibold transition inline-flex items-center justify-center gap-1 min-h-[38px]"
                                title="Ver video del lugar en TikTok"
                              >
                                <Film className="w-3 h-3 text-cyan-400" />
                                <span>TikTok</span>
                              </a>
                            )}
                            {spot.hasMiniSite && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveMiniSiteMode('public');
                                  setActiveMiniSiteCanManage(role === 'propietario');
                                  setActiveMiniSiteIsCheckin(false);
                                  setActiveMiniSiteSpot(spot);
                                }}
                                className="px-2.5 py-2 rounded-xl border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 text-xs font-semibold transition inline-flex items-center justify-center gap-1 min-h-[38px]"
                                title="Ver mini sitio y contacto del rincón"
                              >
                                <Globe className="w-3.5 h-3.5 text-teal-700" />
                                <span>Mini Sitio</span>
                              </button>
                            )}
                            {role === 'propietario' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleStartMemoryAtSpot(spot)}
                                  className={`flex-1 px-3 py-2 rounded-xl ${accentBg} ${accentHover} text-white text-xs font-bold transition flex items-center justify-center gap-1 min-h-[38px] whitespace-nowrap`}
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Crear recuerdo</span>
                                </button>
                                {confirmDeleteSpotId === spot.id ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteHiddenSpotFromApp(spot.id)}
                                      className="px-2.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold min-h-[38px]"
                                    >
                                      Sí
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteSpotId(null)}
                                      className="px-2.5 py-2 rounded-xl bg-stone-200 hover:bg-stone-300 text-stone-800 text-xs font-medium min-h-[38px]"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSpotId(spot.id)}
                                    className="p-2 rounded-xl border border-stone-300 bg-white hover:bg-red-50 hover:border-red-300 text-stone-600 hover:text-red-700 transition min-h-[38px] min-w-[38px] flex items-center justify-center shrink-0"
                                    title="Eliminar rincón oculto"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : galleryLayout === 'map' &&
                (capsule.memories.length > 0 || capsuleSpots.length > 0) ? (
                <StoryTimelineMap
                  capsule={capsule}
                  orderedMemories={orderedMemories}
                  hiddenSpots={capsuleSpots}
                  focusedSpotId={focusedSpotId}
                  sortMode={storySortMode}
                  onChangeSortMode={(mode) => setStorySortMode(mode)}
                  onShuffleFun={() => setFunSeed((s) => s + 1)}
                  onReorderCustom={handleReorderCustom}
                  onMoveMemoryPin={handleMoveMemoryPin}
                  onOpenMemoryModal={(memId) => {
                    const idx = orderedMemories.findIndex((m) => m.id === memId);
                    if (idx >= 0) handleOpenMemory(idx, memId);
                  }}
                  onCreateMemoryAtSpot={handleStartMemoryAtSpot}
                  onDeleteMemory={handleDeleteMemory}
                  onDeleteSpot={handleDeleteHiddenSpotFromApp}
                  isOwner={role === 'propietario'}
                />
              ) : activeMemories.length === 0 ? (
                <div className="bg-white border border-dashed border-stone-300 rounded-3xl p-10 text-center space-y-3">
                  <ImageIcon className="w-10 h-10 text-stone-400 mx-auto" />
                  <h2 className="text-base font-bold text-stone-900">
                    {orientationFilter === 'all'
                      ? 'Aún no hay recuerdos en este lugar'
                      : 'No hay recuerdos con ese formato todavía'}
                  </h2>
                  <p className="text-xs text-stone-500 max-w-md mx-auto">
                    Sube fotos horizontales, verticales o cuadradas (o videos de hasta 15s) y el
                    mosaico se adaptará automáticamente sin perder proporción.
                  </p>
                  {role === 'propietario' && (
                    <button
                      type="button"
                      onClick={openRegularUploadModal}
                      className={`mt-2 px-5 py-2.5 rounded-xl ${accentBg} text-white text-xs font-bold inline-flex items-center gap-1.5 min-h-[42px]`}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Subir primer recuerdo</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* LAYOUT 1: DYNAMIC MIXED-ORIENTATION BENTO MOSAIC */}
                  {galleryLayout === 'mosaic' && (
                    <div className="grid grid-cols-2 md:grid-cols-6 grid-flow-dense auto-rows-[140px] sm:auto-rows-[160px] md:auto-rows-[155px] gap-3 md:gap-4">
                      {activeMemories.map((mem, idx) => {
                        const globalIdx = orderedMemories.findIndex(
                          (m) => m.id === mem.id
                        );
                        const orient = getEffectiveOrientation(mem);
                        return (
                          <div
                            key={mem.id}
                            className={`relative group rounded-2xl overflow-hidden bg-stone-900 border border-stone-200/80 ${getMosaicGridClasses(
                              mem,
                              idx
                            )}`}
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenMemory(globalIdx, mem.id)}
                              className="w-full h-full block text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                            >
                              {mem.type === 'video' ? (
                                <video
                                  src={mem.url}
                                  poster={capsule.coverImage}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  onLoadedMetadata={(e) => {
                                    const v = e.currentTarget;
                                    if (!mem.orientation) {
                                      setDetectedOrientations((prev) => ({
                                        ...prev,
                                        [mem.id]: classifyRatio(
                                          v.videoWidth,
                                          v.videoHeight
                                        ),
                                      }));
                                    }
                                  }}
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                                />
                              ) : (
                                <SafeImage
                                  src={mem.url}
                                  alt={mem.caption}
                                  fallbackTitle={mem.location}
                                  onDimensionsDetected={(detected) => {
                                    if (!mem.orientation && !detectedOrientations[mem.id]) {
                                      setDetectedOrientations((prev) => ({
                                        ...prev,
                                        [mem.id]: detected,
                                      }));
                                    }
                                  }}
                                  className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                                />
                              )}

                              {/* Measured contrast scrim */}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-90 group-hover:opacity-100 transition" />

                              {mem.type === 'video' && (
                                <div className="absolute top-3 left-3 bg-black/75 px-2.5 py-1 rounded-lg text-[11px] text-white flex items-center gap-1 font-mono">
                                  <Play className="w-3 h-3 fill-white" />{' '}
                                  {mem.duration || '15s'}
                                </div>
                              )}

                              <div className="absolute inset-x-0 bottom-0 p-3.5 md:p-4 text-white">
                                <p className="text-xs md:text-sm font-semibold leading-snug line-clamp-2">
                                  {mem.caption}
                                </p>
                                <div className="flex items-center gap-1.5 text-[11px] text-stone-300 mt-1 font-mono">
                                  <span>{mem.date}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{orientationLabel(orient)}</span>
                                  {mem.author && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="font-sans text-amber-200 truncate">
                                        {mem.author}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </button>

                            {/* Owner quick star toggle to feature any photo */}
                            {role === 'propietario' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdateMemoryMeta(mem.id, {
                                    featured: !mem.featured,
                                  });
                                }}
                                title={
                                  mem.featured
                                    ? 'Quitar de destacado'
                                    : 'Destacar en mosaico'
                                }
                                className={`absolute top-3 right-3 p-2 rounded-xl backdrop-blur-md transition min-w-[36px] min-h-[36px] flex items-center justify-center ${
                                  mem.featured
                                    ? 'bg-amber-500 text-stone-950 opacity-100'
                                    : 'bg-black/55 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-black/80'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    mem.featured ? 'fill-stone-950' : ''
                                  }`}
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}

                      {role === 'propietario' &&
                        (photoCount < maxPhotos || videoCount < maxVideos) && (
                          <button
                            type="button"
                            onClick={openRegularUploadModal}
                            className="col-span-2 md:col-span-2 row-span-1 md:row-span-2 border-2 border-dashed border-stone-300 rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-1.5 bg-white hover:border-amber-600 hover:bg-amber-50/40 transition cursor-pointer"
                          >
                            <Plus className={`w-6 h-6 ${accentText}`} />
                            <span className="text-xs font-bold text-stone-900">
                              Agregar foto o video
                            </span>
                            <span className="text-[11px] text-stone-500">
                              Horizontal, vertical o cuadrada
                            </span>
                          </button>
                        )}
                    </div>
                  )}

                  {/* LAYOUT 2: ORGANIC ZERO-CROP MASONRY (EXACT ASPECT RATIOS) */}
                  {galleryLayout === 'masonry' && (
                    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
                      {activeMemories.map((mem) => {
                        const globalIdx = orderedMemories.findIndex(
                          (m) => m.id === mem.id
                        );
                        const orient = getEffectiveOrientation(mem);
                        return (
                          <button
                            type="button"
                            key={mem.id}
                            onClick={() => handleOpenMemory(globalIdx, mem.id)}
                            className="break-inside-avoid w-full text-left bg-white rounded-2xl overflow-hidden border border-stone-200 hover:shadow-md transition group block cursor-pointer"
                          >
                            <div
                              className={`relative w-full bg-stone-900 overflow-hidden ${
                                mem.type === 'video' ? getNaturalAspectClass(mem) : ''
                              }`}
                            >
                              {mem.type === 'video' ? (
                                <video
                                  src={mem.url}
                                  poster={capsule.coverImage}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <SafeImage
                                  src={mem.url}
                                  alt={mem.caption}
                                  fallbackTitle={mem.location}
                                  onDimensionsDetected={(detected) => {
                                    if (!mem.orientation && !detectedOrientations[mem.id]) {
                                      setDetectedOrientations((prev) => ({
                                        ...prev,
                                        [mem.id]: detected,
                                      }));
                                    }
                                  }}
                                  className="w-full h-auto block group-hover:scale-[1.02] transition duration-300"
                                />
                              )}
                              {mem.type === 'video' && (
                                <div className="absolute top-2.5 right-2.5 bg-black/75 px-2.5 py-1 rounded-lg text-[11px] text-white flex items-center gap-1 font-mono">
                                  <Play className="w-3 h-3 fill-white" />{' '}
                                  {mem.duration || '15s'}
                                </div>
                              )}
                            </div>

                            <div className="p-4 space-y-1.5">
                              <p className="text-sm text-stone-900 font-medium leading-snug">
                                {mem.caption}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500">
                                <span className="font-mono">{mem.date}</span>
                                <span aria-hidden="true">·</span>
                                <span>{mem.location}</span>
                                <span aria-hidden="true">·</span>
                                <span>{orientationLabel(orient)}</span>
                                {mem.author && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-indigo-700">
                                      {mem.author}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* LAYOUT 3: CINEMATIC PRESENTACIÓN / SLIDESHOW */}
                  {galleryLayout === 'slideshow' &&
                    orderedMemories.length > 0 && (() => {
                      const safeIdx = Math.min(
                        slideIndex,
                        orderedMemories.length - 1
                      );
                      const current = orderedMemories[safeIdx];
                      return (
                        <div className="bg-neutral-950 rounded-3xl overflow-hidden text-white border border-neutral-800">
                          <div className="relative min-h-[420px] md:min-h-[520px] flex items-center justify-center p-4 md:p-8 overflow-hidden">
                            {/* Ambient blurred backdrop matching active photo */}
                            <div className="absolute inset-0 z-0 opacity-30 blur-2xl scale-110 pointer-events-none">
                              <SafeImage
                                src={
                                  current.type === 'image'
                                    ? current.url
                                    : capsule.coverImage
                                }
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-4">
                              <div className="w-full flex items-center justify-center max-h-[56vh]">
                                {current.type === 'video' ? (
                                  <video
                                    src={current.url}
                                    poster={capsule.coverImage}
                                    controls
                                    playsInline
                                    className="max-h-[54vh] max-w-full rounded-2xl shadow-2xl object-contain bg-black"
                                  />
                                ) : (
                                  <SafeImage
                                    src={current.url}
                                    alt={current.caption}
                                    className="max-h-[54vh] max-w-full rounded-2xl shadow-2xl object-contain"
                                  />
                                )}
                              </div>
                            </div>

                            {/* Prev / Next arrows */}
                            {orderedMemories.length > 1 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSlideIndex(
                                      (safeIdx - 1 + orderedMemories.length) %
                                        orderedMemories.length
                                    )
                                  }
                                  aria-label="Anterior"
                                  className="absolute left-3 md:left-5 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                                >
                                  <ChevronLeft className="w-5 h-5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSlideIndex(
                                      (safeIdx + 1) % orderedMemories.length
                                    )
                                  }
                                  aria-label="Siguiente"
                                  className="absolute right-3 md:right-5 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-black/60 hover:bg-black/85 text-white transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                                >
                                  <ChevronRight className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </div>

                          {/* Caption & Controls Bar */}
                          <div className="bg-neutral-900/90 border-t border-neutral-800 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                              <p className="text-sm md:text-base font-semibold text-white">
                                {current.caption}
                              </p>
                              <p className="text-xs text-neutral-400 mt-0.5 font-mono">
                                {current.dayLabel ? `${current.dayLabel} · ` : ''}
                                {current.date} · {current.location} ·{' '}
                                {safeIdx + 1} / {orderedMemories.length}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setIsSlideshowPlaying(!isSlideshowPlaying)
                                }
                                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 min-h-[40px]"
                              >
                                {isSlideshowPlaying ? (
                                  <>
                                    <Pause className="w-3.5 h-3.5" />
                                    <span>Pausar</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Reproducir</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Filmstrip thumbnails */}
                          <div className="bg-black/70 px-4 py-3 flex items-center gap-2.5 overflow-x-auto border-t border-neutral-800">
                            {orderedMemories.map((m, idx) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  handleOpenMemory(idx, m.id);
                                  setSlideIndex(idx);
                                }}
                                className={`relative h-14 w-20 rounded-lg overflow-hidden shrink-0 border-2 transition ${
                                  idx === safeIdx
                                    ? 'border-amber-500 opacity-100'
                                    : 'border-transparent opacity-55 hover:opacity-90'
                                }`}
                              >
                                <SafeImage
                                  src={
                                    m.type === 'image' ? m.url : capsule.coverImage
                                  }
                                  alt={m.caption}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                </>
              )}
            </div>
          </main>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* VIEW 2B: SIMPLE PHOTO-FREE GUIDE & PASSPORT (WALK-IN QR VISITORS)   */}
        {/* ------------------------------------------------------------------- */}
        {activeView === 'guide' && capsule && (
          <SimpleGuideView
            capsule={capsule}
            spots={capsuleSpots}
            unlockedSpotIds={unlockedSpotIds}
            chosenNextSpotId={chosenNextSpotId}
            visitorProfile={visitorProfile}
            onChooseNextSpot={handleChooseNextSpot}
            onOpenRegisterModal={() => setShowVisitorModal(true)}
            onOpenMiniSite={(sp) => {
              setActiveMiniSiteMode('public');
              setActiveMiniSiteCanManage(role === 'propietario' && !isWalkinGuideSession);
              setActiveMiniSiteIsCheckin(false);
              setActiveMiniSiteSpot(sp);
            }}
          />
        )}

        {/* ------------------------------------------------------------------- */}
        {/* VIEW 3: MY PLACES / MAGNETS SWITCHER & NFC LINK CREATOR             */}
        {/* ------------------------------------------------------------------- */}
        {activeView === 'keychain' && (
          <main className="flex-1 flex flex-col p-6 md:p-8 max-w-5xl mx-auto w-full gap-6 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-stone-950 tracking-tight">
                  Mis Sitios y Lugares
                </h1>
                <p className="text-xs md:text-sm text-stone-600 mt-1">
                  Elige un álbum, crea nuevos sitios o copia los links para grabar tus chips NFC físicos.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {role === 'propietario' && (
                  <button
                    type="button"
                    onClick={() => setShowKeychainLinkCreator((prev) => !prev)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap ${
                      showKeychainLinkCreator
                        ? 'bg-stone-950 text-white'
                        : 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                    }`}
                  >
                    <Link2 className="w-4 h-4" />
                    <span>
                      {showKeychainLinkCreator
                        ? 'Ver tarjetas de sitios'
                        : 'Creador de links NFC'}
                    </span>
                  </button>
                )}
                {capsule && (
                  <button
                    type="button"
                    onClick={() => setActiveView('home')}
                    className="px-3.5 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Volver al álbum</span>
                  </button>
                )}
              </div>
            </div>

            {role === 'propietario' && showKeychainLinkCreator ? (
              <NfcLinkCreator
                capsules={capsules}
                activeCapsuleId={capsule?.id}
                coverPresets={COVER_PRESETS}
                theme="light"
                onCapsuleCreated={handleCapsuleCreatedFromCreator}
                onCapsuleDeleted={handleCapsuleDeletedFromCreator}
                onOpenCapsule={handleOpenCapsuleFromCreator}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {capsules.map((cap) => {
                  const spotCount = hiddenSpots.filter(
                    (s) => s.capsuleId === cap.id
                  ).length;
                  return (
                    <div
                      key={cap.id}
                      className={`rounded-2xl border overflow-hidden flex flex-col transition bg-white ${
                        activeTagId === cap.id
                          ? 'border-amber-600 shadow-md'
                          : 'border-stone-200 hover:shadow-md'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTagId(cap.id);
                          setActiveView('home');
                          trackAnalyticsEvent('album_view', cap.id);
                        }}
                        className="text-left flex-1 flex flex-col cursor-pointer group"
                      >
                        <div className="relative aspect-[16/10] w-full bg-stone-900 overflow-hidden">
                          <SafeImage
                            src={cap.coverImage}
                            alt={cap.locationName}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-4 text-white">
                            <span className="text-[11px] font-medium text-amber-300">
                              {cap.locationName}
                            </span>
                            <h2 className="text-base font-extrabold leading-snug">
                              {cap.title}
                            </h2>
                          </div>
                        </div>
                      </button>

                      <div className="px-4 py-3 flex items-center justify-between gap-2 text-xs text-stone-600 border-t border-stone-100">
                        <span className="font-mono tabular-nums truncate">
                          {cap.memories.length} recuerdos · {spotCount} rincones
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {role === 'propietario' && (
                            <button
                              type="button"
                              onClick={() => handleCopyCardNfcLink(cap.id)}
                              className="px-2.5 py-1 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-800 text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                              title="Copiar link para grabar en el chip NFC"
                            >
                              {copiedCardLinkId === cap.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  <span>Copiado</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3 text-amber-700" />
                                  <span>Link NFC</span>
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTagId(cap.id);
                              setActiveView('home');
                            }}
                            className="font-semibold text-amber-700 hover:underline flex items-center gap-0.5 whitespace-nowrap"
                          >
                            <span>Abrir</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        )}

        {/* ===================================================================== */}
        {/* EDITORIAL BRAND FOOTER                                                */}
        {/* ===================================================================== */}
        <footer className="mt-auto bg-[#f6f3eb] border-t border-[#7a5839]/20 px-6 md:px-10 py-8 text-stone-800 space-y-6">
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center md:items-start justify-between gap-6 text-center md:text-left">
            {/* Logo and Tagline */}
            <div className="space-y-2 flex flex-col items-center md:items-start max-w-sm">
              <img
                src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
                alt="ANIDA Recuerdos - Conocer, Amar, Proteger"
                className="h-12 md:h-14 w-auto object-contain"
              />
              <p className="text-[11px] text-stone-600 leading-relaxed">
                Cápsulas del tiempo físico-digitales con tecnología NFC que transforman souvenirs artesanales en memorias vivas de cada territorio.
              </p>
            </div>

            {/* Motivational territorial quote */}
            <div className="max-w-md bg-white/80 backdrop-blur-sm border border-[#7a5839]/25 rounded-2xl p-4 shadow-sm text-left space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#7a5839]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>La Memoria de Nuestros Rincones</span>
              </div>
              <blockquote className="text-xs text-stone-700 italic leading-relaxed">
                "Viajar es sembrar recuerdos; volver a ellos es florecer. Cada imán ANIDA guarda la brisa, las olas y la historia irrepetible de quienes habitan y visitan el litoral chileno."
              </blockquote>
              <div className="text-[10px] text-stone-500 font-mono pt-1.5 border-t border-stone-200/60 flex items-center justify-between">
                <span>Pichilemu · Secano Costero · Chile</span>
                <span className="text-[#7a5839] font-semibold">Hecho con identidad local</span>
              </div>
            </div>

            {/* Quick links & badge */}
            <div className="flex flex-col items-center md:items-end space-y-2 text-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Ecosistema ANIDA
              </span>
              <a
                href="https://anida-web.anida-pichilemu.workers.dev/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#7a5839] hover:text-[#583d25] hover:underline"
              >
                <span>Visitar anida-web oficial</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setShowPlaceInfoModal(true)}
                className="text-stone-600 hover:text-stone-950 transition"
              >
                Historia patrimonial de {capsule?.locationName || 'Pichilemu'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('home');
                  setGalleryLayout('spots');
                }}
                className="text-stone-600 hover:text-stone-950 transition"
              >
                Explorar rincones ocultos
              </button>
              <div className="pt-1">
                <span className="inline-block text-[10px] font-mono px-3 py-1 rounded-full bg-[#7a5839]/10 text-[#7a5839] font-bold border border-[#7a5839]/20">
                  NFC Phygital Experience
                </span>
              </div>
            </div>
          </div>

          <div className="max-w-5xl mx-auto pt-4 border-t border-stone-300/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-stone-500">
            <p>
              © {new Date().getFullYear()} ANIDA Recuerdos. Todos los derechos reservados.
            </p>
            <p className="flex items-center gap-1 font-mono text-[10px]">
              <span>Lote activo:</span>
              <strong className="text-stone-800">{capsule?.code || 'PICH-042'}</strong>
              <span>·</span>
              <span>{capsule?.locationName || 'Pichilemu'}</span>
            </p>
          </div>
        </footer>
      </div>

      {/* ===================================================================== */}
      {/* MODAL: OWNER EDITS THEIR PLACE SITE                                   */}
      {/* ===================================================================== */}
      {showEditPlaceModal && capsule && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <form
            onSubmit={handleSaveEditedPlace}
            className="bg-white text-stone-900 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-stone-950">
                Editar mi sitio
              </h3>
              <button
                type="button"
                onClick={() => setShowEditPlaceModal(false)}
                className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Nombre del lugar
              </label>
              <input
                type="text"
                value={editPlaceName}
                onChange={(e) => setEditPlaceName(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Título del álbum
              </label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Ubicación
              </label>
              <input
                type="text"
                value={editGeography}
                onChange={(e) => setEditGeography(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Historia o descripción
              </label>
              <textarea
                rows={3}
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Playlist o canción de Spotify (opcional)
              </label>
              <div className="relative flex items-center">
                <Music className="w-4 h-4 text-emerald-600 absolute left-3 pointer-events-none" />
                <input
                  type="url"
                  value={editSpotifyUrl}
                  onChange={(e) => setEditSpotifyUrl(e.target.value)}
                  placeholder="https://open.spotify.com/playlist/..."
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl pl-9 pr-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-stone-200">
              <span className="block text-xs font-bold text-stone-800">
                Datos de contacto y web del dueño / administrador (opcional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editOwnerName}
                  onChange={(e) => setEditOwnerName(e.target.value)}
                  placeholder="Nombre del dueño / negocio"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={editOwnerPhone}
                  onChange={(e) => setEditOwnerPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={editOwnerEmail}
                  onChange={(e) => setEditOwnerEmail(e.target.value)}
                  placeholder="Correo electrónico"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs"
                />
                <input
                  type="url"
                  value={editOwnerWebsite}
                  onChange={(e) => setEditOwnerWebsite(e.target.value)}
                  placeholder="Página web (https://...)"
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Cambiar portada
              </label>
              <label className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-300 text-xs font-semibold text-stone-800 cursor-pointer inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir nueva imagen</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) readImageAsOptimizedDataUrl(f, (url) => setEditCover(url));
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-stone-950 hover:bg-stone-800 text-white font-bold text-sm transition flex items-center justify-center gap-2 min-h-[48px]"
            >
              <Check className="w-4 h-4" />
              <span>Guardar cambios</span>
            </button>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: UPLOAD MEMORY (Auto-detects Horizontal / Vertical / Square)    */}
      {/* ===================================================================== */}
      {showUploadModal && capsule && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <form
            onSubmit={handleAddMemory}
            className="bg-white text-stone-900 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-stone-950">
                  Subir recuerdo
                </h3>
                <p className="text-xs text-stone-500">
                  En {capsule.locationName} · {photoCount}/{maxPhotos} fotos · {videoCount}/{maxVideos} videos (máx. {MAX_VIDEO_SECONDS}s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setNewGps(null);
                }}
                className="p-2 rounded-xl hover:bg-stone-100 text-stone-500 min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {newGps && (
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Compass className="w-4 h-4 text-teal-700 shrink-0" />
                  <span className="truncate font-medium">
                    Ubicación sugerida fijada: {newLocationLabel || 'Rincón oculto'} ({newGps.lat.toFixed(4)}, {newGps.lng.toFixed(4)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setNewGps(null)}
                  className="text-teal-700 hover:underline font-semibold shrink-0"
                >
                  Desvincular
                </button>
              </div>
            )}

            <label className="border-2 border-dashed border-stone-300 rounded-2xl p-5 text-center bg-stone-50 hover:border-amber-600 transition cursor-pointer block">
              <input
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleFileSelect}
              />
              <Upload className={`w-7 h-7 ${accentText} mx-auto mb-1.5`} />
              <p className="text-sm font-bold text-stone-900">
                {uploadedFileName
                  ? `Archivo: ${uploadedFileName}`
                  : 'Elegir foto o video (máx. 15s)'}
              </p>
            </label>

            {extractedExifNotice && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{extractedExifNotice}</span>
              </div>
            )}

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadedPreviewUrl && (
              <div className="rounded-2xl overflow-hidden border border-stone-200 bg-stone-950 flex items-center justify-center max-h-56">
                {uploadedMediaType === 'video' ? (
                  <video
                    src={uploadedPreviewUrl}
                    controls
                    className="max-h-56 w-full object-contain"
                  />
                ) : (
                  <SafeImage
                    src={uploadedPreviewUrl}
                    alt="Vista previa"
                    className="max-h-56 w-auto object-contain"
                  />
                )}
              </div>
            )}

            {/* Format selector (auto-detected + editable) */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-semibold text-stone-700">
                Encuadre en mosaico:
              </span>
              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl border border-stone-200">
                {(
                  [
                    ['landscape', 'Horizontal'],
                    ['portrait', 'Vertical'],
                    ['square', 'Cuadrada'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setUploadedOrientation(key)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                      uploadedOrientation === key
                        ? 'bg-white text-stone-950 shadow-sm'
                        : 'text-stone-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={uploadedFeatured}
                onChange={(e) => setUploadedFeatured(e.target.checked)}
                className="rounded border-stone-300 text-amber-600 focus:ring-amber-600"
              />
              <span>Destacar en grande dentro del mosaico</span>
            </label>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Descripción o dedicatoria
              </label>
              <input
                type="text"
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder={`Ej. Atardecer en ${capsule.locationName}...`}
                className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Sector o detalle
                </label>
                <input
                  type="text"
                  value={newLocationLabel}
                  onChange={(e) => setNewLocationLabel(e.target.value)}
                  placeholder={capsule.locationName}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Día o etapa
                </label>
                <input
                  type="text"
                  value={newDayLabel}
                  onChange={(e) => setNewDayLabel(e.target.value)}
                  placeholder={`Día ${capsule.memories.length + 1}`}
                  className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                />
              </div>
              {capsule.mode === 'evento' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Tu nombre
                  </label>
                  <input
                    type="text"
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="Ej. Matías Rojas"
                    className="w-full bg-stone-50 border border-stone-300 rounded-xl px-3.5 py-2 text-sm text-stone-900"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!newCaption.trim()}
              className={`w-full py-3.5 px-6 rounded-2xl text-white font-bold shadow-sm ${accentBg} ${accentHover} disabled:opacity-50 transition flex items-center justify-center gap-2 min-h-[48px]`}
            >
              <Send className="w-4 h-4" />
              <span>Guardar en el álbum</span>
            </button>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: PLACE STORY & LOCATION DETAILS                                 */}
      {/* ===================================================================== */}
      {showPlaceInfoModal && capsule && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white text-stone-900 rounded-3xl max-w-2xl w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="relative aspect-[16/9] bg-stone-900">
              <SafeImage
                src={capsule.coverImage}
                alt={capsule.locationName}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setShowPlaceInfoModal(false)}
                className="absolute top-3 right-3 p-2.5 rounded-xl bg-black/60 hover:bg-black/80 text-white min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex flex-col justify-end p-5 text-white pointer-events-none">
                <p className="text-xs font-mono text-amber-300">
                  {capsule.infographic.coordinatesLabel}
                </p>
                <h3 className="text-2xl font-extrabold">{capsule.locationName}</h3>
                <p className="text-xs text-stone-200 mt-0.5">
                  {capsule.infographic.fullGeography}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4 text-sm text-stone-700 leading-relaxed">
              <p>{capsule.infographic.summary}</p>

              {(capsule.ownerName || capsule.ownerPhone || capsule.ownerEmail || capsule.ownerWebsite) && (
                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-2">
                  <h4 className="text-xs font-extrabold text-amber-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700" />
                    <span>Administración y Contacto del Lugar / Dueños</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-800">
                    {capsule.ownerName && (
                      <p><span className="font-semibold text-stone-600">Dueño/Encargado:</span> {capsule.ownerName}</p>
                    )}
                    {capsule.ownerPhone && (
                      <p><span className="font-semibold text-stone-600">Teléfono:</span> <a href={`tel:${capsule.ownerPhone}`} className="text-amber-800 underline font-mono">{capsule.ownerPhone}</a></p>
                    )}
                    {capsule.ownerEmail && (
                      <p><span className="font-semibold text-stone-600">Correo:</span> <a href={`mailto:${capsule.ownerEmail}`} className="text-amber-800 underline">{capsule.ownerEmail}</a></p>
                    )}
                    {capsule.ownerWebsite && (
                      <p><span className="font-semibold text-stone-600">Web:</span> <a href={capsule.ownerWebsite} target="_blank" rel="noreferrer" className="text-amber-800 underline font-mono break-all">{capsule.ownerWebsite}</a></p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-stone-100">
                <div>
                  <h4 className="text-xs font-bold text-stone-500 mb-1">Historia</h4>
                  <p className="text-xs md:text-sm">{capsule.infographic.history}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-500 mb-1">
                    Detalles del sitio
                  </h4>
                  <p className="text-xs md:text-sm">
                    {capsule.infographic.heritageAndTraditions}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
                <a
                  href={`https://www.openstreetmap.org/?mlat=${capsule.infographic.latitude}&mlon=${capsule.infographic.longitude}#map=15/${capsule.infographic.latitude}/${capsule.infographic.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-stone-950 text-white text-xs font-bold hover:bg-stone-800 transition flex items-center gap-1.5 min-h-[44px]"
                >
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Ver en mapa abierto</span>
                </a>
                <button
                  type="button"
                  onClick={() => setShowPlaceInfoModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50 transition min-h-[44px]"
                >
                  Volver al álbum
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: OWNER VISITOR PORTAL & VISIT QR GENERATOR                      */}
      {/* ===================================================================== */}
      {showOwnerVisitorPortal && capsule && (
        <OwnerVisitorPortal
          capsule={capsule}
          hiddenSpots={hiddenSpots}
          onUpdateCapsule={(updated) => {
            setCapsule(updated);
            setCapsules((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
            persistCapsule(updated);
          }}
          onClose={() => setShowOwnerVisitorPortal(false)}
        />
      )}

      {activeMiniSiteSpot && (
        <SpotMiniSiteModal
          spot={activeMiniSiteSpot}
          capsule={capsules.find((c) => c.id === activeMiniSiteSpot.capsuleId) || capsule}
          initialMode={activeMiniSiteMode}
          canAccessOwnerPanel={activeMiniSiteCanManage}
          isCheckinUnlock={activeMiniSiteIsCheckin}
          isWalkinMode={isWalkinGuideSession}
          sectorSpotsCount={
            hiddenSpots.filter((s) => s.capsuleId === activeMiniSiteSpot.capsuleId).length
          }
          visitorProfile={visitorProfile}
          onOpenRegisterModal={() => {
            setActiveMiniSiteSpot(null);
            setActiveMiniSiteIsCheckin(false);
            setShowVisitorModal(true);
          }}
          onUpdateSpot={(updated) => {
            setHiddenSpots((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
            setActiveMiniSiteSpot(updated);
            upsertLocalSpot(updated);
            fetch('/api/hidden-spots', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(updated),
            }).catch(() => {});
          }}
          onPassportUpdated={(ids) => {
            setUnlockedSpotIds(ids);
            if (chosenNextSpotId && ids.includes(chosenNextSpotId) && capsule?.id) {
              setChosenNextSpotId(null);
              try {
                localStorage.removeItem(`anida_next_spot:${capsule.id}`);
              } catch {
                // ignore
              }
            }
            if (visitorProfile) {
              const merged = Array.from(
                new Set([...(visitorProfile.visitedSpotIds || []), ...ids])
              );
              const updatedProf: VisitorPassportProfile = {
                ...visitorProfile,
                visitedSpotIds: merged,
                updatedAt: new Date().toISOString(),
              };
              setVisitorProfile(updatedProf);
              saveVisitorProfile(updatedProf);
              fetch('/api/guide-visitors', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedProf),
              })
                .then(() => setAnalyticsRefreshSignal((n) => n + 1))
                .catch(() => {});
            }
          }}
          onOpenSimpleGuide={() => {
            setActiveMiniSiteSpot(null);
            setActiveMiniSiteIsCheckin(false);
            setIsWalkinGuideSession(true);
            setActiveView('guide');
          }}
          onUploadMemoryAtSpot={(sp) => {
            setActiveMiniSiteSpot(null);
            handleStartMemoryAtSpot(sp);
          }}
          onClose={() => {
            setActiveMiniSiteSpot(null);
            setActiveMiniSiteIsCheckin(false);
          }}
        />
      )}

      {showVisitorModal && capsule && (
        <VisitorPassportModal
          capsule={capsule}
          spots={capsuleSpots}
          unlockedSpotIds={unlockedSpotIds}
          chosenNextSpotId={chosenNextSpotId}
          visitorId={getVisitorId()}
          defaultVisitorType={isWalkinGuideSession ? 'guia_visitante' : 'comprador_album'}
          existingProfile={visitorProfile}
          onChooseNextSpot={handleChooseNextSpot}
          onProfileSaved={(profile, mergedSpotIds) => {
            setVisitorProfile(profile);
            setUnlockedSpotIds(mergedSpotIds);
            try {
              localStorage.setItem(
                `anida_unlocked_spots:${capsule.id}`,
                JSON.stringify(mergedSpotIds)
              );
            } catch {
              // ignore
            }
            setAnalyticsRefreshSignal((n) => n + 1);
          }}
          onProfileCleared={() => {
            setVisitorProfile(null);
          }}
          onClose={() => setShowVisitorModal(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL: FULLSCREEN LIGHTBOX VIEWER                                     */}
      {/* ===================================================================== */}
      {selectedStoryIndex !== null &&
        capsule &&
        orderedMemories[selectedStoryIndex] && (() => {
          const mem = orderedMemories[selectedStoryIndex];
          const orient = getEffectiveOrientation(mem);
          return (
            <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 md:p-8 animate-fadeIn text-white">
              <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
                <div className="text-xs font-mono text-stone-300 truncate">
                  {mem.dayLabel ? `${mem.dayLabel} · ` : ''}
                  {mem.date} · {mem.location}
                </div>

                <div className="flex items-center gap-2">
                  {role === 'propietario' && (
                    <>
                      <div className="hidden sm:flex items-center gap-1 bg-white/10 p-1 rounded-xl">
                        {(
                          [
                            ['landscape', 'Horiz.'],
                            ['portrait', 'Vert.'],
                            ['square', 'Cuad.'],
                          ] as const
                        ).map(([k, lbl]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() =>
                              handleUpdateMemoryMeta(mem.id, { orientation: k })
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                              orient === k
                                ? 'bg-amber-500 text-stone-950'
                                : 'text-stone-200 hover:bg-white/10'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateMemoryMeta(mem.id, { featured: !mem.featured })
                        }
                        title={
                          mem.featured ? 'Quitar destacado' : 'Destacar en mosaico'
                        }
                        className={`p-2.5 rounded-xl transition min-w-[44px] min-h-[44px] flex items-center justify-center ${
                          mem.featured
                            ? 'bg-amber-500 text-stone-950'
                            : 'bg-white/10 hover:bg-white/20 text-white'
                        }`}
                      >
                        <Star
                          className={`w-4 h-4 ${mem.featured ? 'fill-stone-950' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMemory(mem.id)}
                        className="p-2.5 rounded-xl bg-white/10 hover:bg-red-600/80 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                        title="Eliminar recuerdo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedStoryIndex(null)}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="my-auto max-w-5xl w-full mx-auto flex items-center justify-center max-h-[70vh]">
                {mem.type === 'video' ? (
                  <video
                    src={mem.url}
                    poster={capsule.coverImage}
                    controls
                    autoPlay
                    playsInline
                    className="max-h-[68vh] max-w-full rounded-2xl object-contain bg-black"
                  />
                ) : (
                  <SafeImage
                    src={mem.url}
                    alt={mem.caption}
                    className="max-h-[68vh] max-w-full rounded-2xl object-contain"
                  />
                )}
              </div>

              <div className="max-w-3xl w-full mx-auto space-y-4">
                <p className="text-sm md:text-base text-center font-medium text-stone-100">
                  {mem.caption}
                </p>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStoryIndex(
                        (selectedStoryIndex - 1 + orderedMemories.length) %
                          orderedMemories.length
                      )
                    }
                    className="px-4 py-2.5 bg-white/15 hover:bg-white/25 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    Anterior
                  </button>
                  <span className="text-xs font-mono text-stone-400">
                    {selectedStoryIndex + 1} / {orderedMemories.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedStoryIndex(
                        (selectedStoryIndex + 1) % orderedMemories.length
                      )
                    }
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl text-xs font-bold min-h-[44px]"
                  >
                    Siguiente
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* ===================================================================== */}
      {/* MODAL: SHARE VIA WHATSAPP & INSTAGRAM                                 */}
      {/* ===================================================================== */}
      {showShareModal && capsule && (
        <ShareStoryModal
          capsule={capsule}
          orderedMemories={orderedMemories}
          sortMode={storySortMode}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* HIDDEN ACCESS MODAL (Zero password hint in UI)                        */}
      {/* ===================================================================== */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-6 animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-700 rounded-3xl p-6 text-white max-w-sm w-full shadow-2xl text-center space-y-4">
            <div className="w-28 h-14 mx-auto flex items-center justify-center p-2 bg-white/5 rounded-2xl border border-white/10">
              <img
                src="/assets/aistudio/Anida_Recuerdos_b0f50b4b.webp"
                alt="ANIDA Recuerdos"
                className="w-full h-full object-contain brightness-125"
              />
            </div>
            <h3 className="text-lg font-extrabold">Acceso Administración ANIDA</h3>
            <p className="text-xs text-neutral-400">
              Ingresa la clave maestra para acceder al creador de links, observatorio de métricas y manual técnico.
            </p>

            <form onSubmit={handleVerifyPassword} className="space-y-3">
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-white font-bold tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-amber-500"
                autoFocus
              />
              {passwordError && (
                <p className="text-xs text-red-400 font-semibold">
                  Clave incorrecta. Intenta nuevamente.
                </p>
              )}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordInput('');
                    setPasswordError(false);
                  }}
                  className="flex-1 py-2.5 bg-neutral-800 text-neutral-300 rounded-xl font-semibold text-xs hover:bg-neutral-700 transition min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-amber-600 text-white rounded-xl font-bold text-xs hover:bg-amber-500 transition shadow min-h-[44px]"
                >
                  Ingresar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
