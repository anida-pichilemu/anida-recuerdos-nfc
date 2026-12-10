import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  CLOUDFLARE_DEPLOY_EXPORT_MD,
  OPERATIONS_MANUAL,
  PITCH_TEXT_CORFO,
  README_EXPORT_MD,
  TECHNICAL_MANUAL,
  USER_MANUAL,
} from './src/data/documentationContent';

const app = express();
app.use(express.json({ limit: '10mb' }));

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

// Initial Verified Database State (Simulation of Cloudflare D1 Database)
const dbCapsules: Record<string, any> = {
  'pichilemu-042': {
    id: 'pichilemu-042',
    tagUrl: 'anida.cl/r/pichilemu-042',
    mode: 'turismo',
    code: 'PICH-042',
    title: 'Pichilemu y Punta de Lobos',
    subtitle: 'ANIDA Recuerdos • Capital del Surf y Patrimonio Costero',
    batch: 'Pichilemu • Lote #042',
    locationName: 'Pichilemu',
    coverImage: '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
    pin: '1234',
    maxSlots: 35,
    maxPhotos: 30,
    maxVideos: 5,
    infographic: {
      fullGeography: 'Pichilemu, Provincia de Cardenal Caro, Región del Libertador General Bernardo O’Higgins, Chile',
      summary:
        'Pichilemu, cuyo nombre en mapudungún significa «bosque pequeño», es la capital de la provincia de Cardenal Caro y el principal balneario costero de la Región de O’Higgins. Reconocida mundialmente como la capital chilena del surf gracias a sus rompientes de clase internacional en Punta de Lobos y La Puntilla, la ciudad combina historia ferroviaria, arquitectura patrimonial de fines del siglo XIX y extensas playas de arena gris rodeadas de bosques de pinos y cipreses.',
      history:
        'Su consolidación urbana comenzó a fines del siglo XIX bajo el impulso de Agustín Ross Edwards, quien construyó el hotel, el casino (actual Centro Cultural Agustín Ross) y el parque homónimo. La llegada del ramal ferroviario desde San Fernando en 1926 la conectó definitivamente con el valle central.',
      heritageAndTraditions:
        'Destacan los Monumentos Históricos Nacionales como el Centro Cultural y Parque Agustín Ross, la ex Estación de Ferrocarriles, las playas Infiernillo y La Puntilla, y la Reserva Mundial de Surf en Punta de Lobos con sus icónicos roqueríos denominados «Los Morros».',
      highlights: [
        { label: 'Punta de Lobos', detail: 'Reserva Mundial de Surf con olas de hasta 10 metros y acantilados con miradores.' },
        { label: 'Parque Agustín Ross', detail: 'Monumento Histórico Nacional inaugurado en 1885 frente al mar.' },
        { label: 'Playa Infiernillo', detail: 'Sector costero emblemático al sur del centro urbano, punto tradicional de pesca y paseos.' },
      ],
      coordinatesLabel: '34°23′07″S 72°00′18″O',
      latitude: -34.3853,
      longitude: -72.005,
      sources: [
        { title: 'Ilustre Municipalidad de Pichilemu - Turismo', uri: 'https://www.pichilemu.cl/' },
        { title: 'Pichilemu - Wikipedia', uri: 'https://es.wikipedia.org/wiki/Pichilemu' },
      ],
    },
    memories: [
      {
        id: 'm1',
        type: 'image',
        orientation: 'landscape',
        featured: true,
        url: '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
        caption: 'Atardecer dorado frente a Los Morros en Punta de Lobos.',
        date: '15 Feb 2026',
        timestamp: '2026-02-15T19:45:00',
        dayLabel: 'Día 1',
        location: 'Punta de Lobos, Pichilemu',
        gps: { lat: -34.4285, lng: -72.0392 },
      },
      {
        id: 'm2',
        type: 'image',
        orientation: 'portrait',
        url: '/src/assets/images/memory_vertical_surf_cliff_1796841152290.jpg',
        caption: 'Caminata por la pasarela de madera después de la última sesión de surf.',
        date: '16 Feb 2026',
        timestamp: '2026-02-16T10:15:00',
        dayLabel: 'Día 2',
        location: 'Mirador Sur, Punta de Lobos',
        gps: { lat: -34.4312, lng: -72.0375 },
      },
      {
        id: 'm3',
        type: 'image',
        orientation: 'square',
        url: '/src/assets/images/memory_square_coastal_picnic_1796841153123.jpg',
        caption: 'Desayuno tranquilo en la terraza mirando el Pacífico.',
        date: '17 Feb 2026',
        timestamp: '2026-02-17T09:30:00',
        dayLabel: 'Día 3',
        location: 'La Puntilla, Pichilemu',
        gps: { lat: -34.3818, lng: -72.0148 },
      },
      {
        id: 'm4',
        type: 'image',
        orientation: 'portrait',
        url: '/src/assets/images/memory_vertical_pine_trail_1796841153467.jpg',
        caption: 'Sendero entre pinos y eucaliptos bajando hacia la playa.',
        date: '18 Feb 2026',
        timestamp: '2026-02-18T16:40:00',
        dayLabel: 'Día 4',
        location: 'Bosque Parque Ross, Pichilemu',
        gps: { lat: -34.3858, lng: -72.0109 },
      },
      {
        id: 'm5',
        type: 'image',
        orientation: 'square',
        url: '/src/assets/images/memory_square_beach_bonfire_1796841153842.jpg',
        caption: 'Fogata al anochecer en la arena negra con los amigos.',
        date: '19 Feb 2026',
        timestamp: '2026-02-19T20:30:00',
        dayLabel: 'Día 5',
        location: 'Playa Infiernillo, Pichilemu',
        gps: { lat: -34.3970, lng: -72.0240 },
      },
    ],
  },
  'ciruelos-015': {
    id: 'ciruelos-015',
    tagUrl: 'anida.cl/r/ciruelos-015',
    mode: 'turismo',
    code: 'CIR-015',
    title: 'Tardes en Ciruelos',
    subtitle: 'Álbum personal · Patrimonio Rural',
    batch: 'Ciruelos • Lote #015',
    locationName: 'Ciruelos',
    coverImage: '/src/assets/images/ciruelos_iglesia_rural_1796838161985.jpg',
    pin: '5678',
    maxSlots: 35,
    maxPhotos: 30,
    maxVideos: 5,
    infographic: {
      fullGeography: 'Ciruelos, Comuna de Pichilemu, Provincia de Cardenal Caro, Región de O’Higgins, Chile',
      summary:
        'Ciruelos es una localidad rural emblemática ubicada a unos 12 kilómetros al este de Pichilemu, en el corazón del secano costero de Cardenal Caro. Su paisaje de lomas suaves, antiguos caminos de tierra, casas de adobe con corredores y bosques de eucaliptos y espinos resguarda la memoria campesina más profunda de la comuna.',
      history:
        'Con orígenes parroquiales que se remontan al siglo XIX, Ciruelos fue durante décadas el principal centro religioso y comunitario del sector rural interior de Pichilemu.',
      heritageAndTraditions:
        'Sobresalen la arquitectura vernácula de su templo en adobe, madera y teja chilena, y el Museo del Niño Rural.',
      highlights: [
        { label: 'Parroquia San Andrés', detail: 'Templo rural tradicional en adobe y tejas.' },
        { label: 'Museo del Niño Rural', detail: 'Espacio cultural dedicado a la infancia campesina.' },
      ],
      coordinatesLabel: '34°25′12″S 71°54′30″O',
      latitude: -34.42,
      longitude: -71.9083,
      sources: [
        { title: 'Ciruelos (Pichilemu) - Wikipedia', uri: 'https://es.wikipedia.org/wiki/Ciruelos_(Chile)' },
      ],
    },
    memories: [
      {
        id: 'c1',
        type: 'image',
        orientation: 'landscape',
        featured: true,
        url: '/src/assets/images/ciruelos_iglesia_rural_1796838161985.jpg',
        caption: 'Fachada tradicional de la iglesia rural de Ciruelos con su campanario de madera y tejas.',
        date: '10 Ene 2026',
        timestamp: '2026-01-10T17:30:00',
        dayLabel: 'Día 1',
        location: 'Parroquia de Ciruelos',
        gps: { lat: -34.42, lng: -71.9083 },
      },
      {
        id: 'c2',
        type: 'image',
        orientation: 'portrait',
        url: '/src/assets/images/memory_vertical_pine_trail_1796841153467.jpg',
        caption: 'Caminata de regreso por los senderos de eucalipto.',
        date: '11 Ene 2026',
        timestamp: '2026-01-11T10:15:00',
        dayLabel: 'Día 2',
        location: 'Camino Real a Ciruelos',
        gps: { lat: -34.414, lng: -71.922 },
      },
      {
        id: 'c3',
        type: 'image',
        orientation: 'square',
        url: '/src/assets/images/memory_square_coastal_picnic_1796841153123.jpg',
        caption: 'Once de campo con pan amasado y café recién pasado.',
        date: '11 Ene 2026',
        timestamp: '2026-01-11T18:20:00',
        dayLabel: 'Día 2',
        location: 'Sector El Sauce, Ciruelos',
        gps: { lat: -34.4255, lng: -71.899 },
      },
    ],
  },
  'panul-008': {
    id: 'panul-008',
    tagUrl: 'anida.cl/r/panul-008',
    mode: 'turismo',
    code: 'PAN-008',
    title: 'Pañul, Tierra de Alfareras',
    subtitle: 'Álbum personal · Greda Blanca y Arcilla',
    batch: 'Pañul • Lote #008',
    locationName: 'Pañul',
    coverImage: '/src/assets/images/panul_alfareria_greda_1796838163492.jpg',
    pin: '9012',
    maxSlots: 35,
    maxPhotos: 30,
    maxVideos: 5,
    infographic: {
      fullGeography: 'Pañul, Comuna de Pichilemu, Provincia de Cardenal Caro, Región de O’Higgins, Chile',
      summary:
        'Pañul es una localidad rural situada a 18 kilómetros al noreste de Pichilemu, reconocida como la cuna de la alfarería tradicional en greda blanca y arcilla roja de la zona central.',
      history:
        'Durante generaciones, las familias de loceras de Pañul han mantenido viva una técnica alfarera ancestral trabajada a mano con vetas locales de arcilla y greda blanca.',
      heritageAndTraditions:
        'Cada pieza —fuentes, cántaros, ollas, jarros y pailas— es modelada sin torno, bruñida con piedra lisa de río y cocida en hornos tradicionales de leña.',
      highlights: [
        { label: 'Greda Blanca y Roja', detail: 'Extracción local de vetas minerales de los cerros de Pañul.' },
        { label: 'Talleres de Loceras', detail: 'Ruta de talleres familiares abiertos todo el año.' },
      ],
      coordinatesLabel: '34°22′48″S 71°51′36″O',
      latitude: -34.38,
      longitude: -71.86,
      sources: [
        { title: 'Alfarería de Pañul - SIGPA Patrimonio Cultural', uri: 'https://www.sigpa.cl/' },
      ],
    },
    memories: [
      {
        id: 'p1',
        type: 'image',
        orientation: 'landscape',
        featured: true,
        url: '/src/assets/images/panul_alfareria_greda_1796838163492.jpg',
        caption: 'Piezas de alfarería tradicional en greda blanca y arcilla bruñida en taller de Pañul.',
        date: '22 Feb 2026',
        location: 'Sector Alfarero de Pañul',
        gps: { lat: -34.38, lng: -71.86 },
      },
    ],
  },
  'cahuil-022': {
    id: 'cahuil-022',
    tagUrl: 'anida.cl/r/cahuil-022',
    mode: 'turismo',
    code: 'CAH-022',
    title: 'Cáhuil, Salinas y Estuario',
    subtitle: 'Álbum personal · Sal de Mar y Humedal',
    batch: 'Cáhuil • Lote #022',
    locationName: 'Cáhuil',
    coverImage: '/src/assets/images/cahuil_salinas_estuario_1796838163404.jpg',
    pin: '3456',
    maxSlots: 35,
    maxPhotos: 30,
    maxVideos: 5,
    infographic: {
      fullGeography: 'Cáhuil, Comuna de Pichilemu, Provincia de Cardenal Caro, Región de O’Higgins, Chile',
      summary:
        'Cáhuil —«lugar de gaviotas» en mapudungún— es una localidad costera ubicada 15 kilómetros al sur de Pichilemu, célebre por sus espejos de agua, su humedal y sus históricas salinas artesanales.',
      history:
        'La extracción de sal de mar en Cáhuil se remonta a épocas prehispánicas y cuenta con reconocimiento de Tesoros Humanos Vivos y Denominación de Origen.',
      heritageAndTraditions:
        'Entre primavera y verano se cosechan cristales de sal pura en cuarteles de barro divididos por pasarelas de madera.',
      highlights: [
        { label: 'Salinas de Cáhuil', detail: 'Sal de mar artesanal con Denominación de Origen.' },
        { label: 'Laguna y Avifauna', detail: 'Humedal costero hábitat de cisnes de cuello negro y garzas.' },
      ],
      coordinatesLabel: '34°28′50″S 72°00′50″O',
      latitude: -34.4806,
      longitude: -72.0139,
      sources: [
        { title: 'Cáhuil - Wikipedia', uri: 'https://es.wikipedia.org/wiki/C%C3%A1huil' },
      ],
    },
    memories: [
      {
        id: 'h1',
        type: 'image',
        orientation: 'landscape',
        featured: true,
        url: '/src/assets/images/cahuil_salinas_estuario_1796838163404.jpg',
        caption: 'Cuarteles de evaporación solar y cosecha de sal artesanal en las Salinas de Cáhuil.',
        date: '25 Feb 2026',
        location: 'Salinas de Cáhuil',
        gps: { lat: -34.4806, lng: -72.0139 },
      },
    ],
  },
  '4medio-108': {
    id: '4medio-108',
    tagUrl: 'anida.cl/r/4medio-108',
    mode: 'evento',
    code: '4MED-2026',
    title: 'Generación 4° Medio San Lucas',
    subtitle: 'Álbum compartido · Anuario Viviente',
    batch: 'Colegio San Lucas • Lote #108',
    locationName: 'Colegio San Lucas',
    coverImage: '/src/assets/images/generacion_cuarto_medio_1796838163932.jpg',
    pin: '2026',
    maxSlots: 35,
    maxPhotos: 30,
    maxVideos: 5,
    infographic: {
      fullGeography: 'Colegio San Lucas, Generación 2026',
      summary:
        'Álbum conmemorativo colaborativo para reunir las fotografías, videos de 15 segundos y dedicatorias del último año escolar de la Generación 2026.',
      history:
        'Anuario físico-digital de la promoción 2026, preservado por sus propios integrantes.',
      heritageAndTraditions:
        'Incluye firmas de compañeros, últimos timbres de campana y dedicatorias familiares.',
      highlights: [
        { label: 'Modo Colaborativo', detail: 'Hasta 40 recuerdos compartidos con PIN grupal.' },
        { label: 'Dedicatorias Firmadas', detail: 'Cada fotografía registra el nombre del autor.' },
      ],
      coordinatesLabel: 'Promoción 2026',
      latitude: -33.448,
      longitude: -70.669,
      sources: [],
    },
    memories: [
      {
        id: 'e1',
        type: 'image',
        orientation: 'landscape',
        featured: true,
        url: '/src/assets/images/generacion_cuarto_medio_1796838163932.jpg',
        caption: 'La última foto juntos en el patio central antes del toque de campana final.',
        author: 'Sofía Valenzuela',
        date: '04 Dic 2026',
        location: 'Patio Principal',
        gps: { lat: -33.448, lng: -70.669 },
      },
      {
        id: 'e2',
        type: 'image',
        orientation: 'square',
        url: '/src/assets/images/memory_square_beach_bonfire_1796841153842.jpg',
        caption: 'Paseo de fin de año junto al mar.',
        author: 'Matías Rojas',
        date: '05 Dic 2026',
        location: 'Gira de Estudios',
        gps: { lat: -34.39, lng: -72.01 },
      },
    ],
  },
};

const OPEN_DATA_HEADERS = {
  'User-Agent': 'ANIDA-Recuerdos/1.0 (https://anida-web.anida-pichilemu.workers.dev/)',
  'Accept-Language': 'es-CL,es;q=0.9',
};

function normalizeGeoStringForSearch(raw: string): string {
  return raw
    .replace(/\bcomuna\s+de\s+/gi, '')
    .replace(/\bprovincia\s+de\s+/gi, '')
    .replace(/\b(vi|6ta|sexta)\s+regi[oó]n(\s+de\s+o['’]higgins)?/gi, "Región de O'Higgins")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeToken(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatDMS(lat: number, lon: number): string {
  const toDMS = (val: number, pos: string, neg: string) => {
    const dir = val >= 0 ? pos : neg;
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const minFloat = (abs - deg) * 60;
    const min = Math.floor(minFloat);
    const sec = Math.round((minFloat - min) * 60);
    return `${deg}°${String(min).padStart(2, '0')}′${String(sec).padStart(2, '0')}″${dir}`;
  };
  return `${toDMS(lat, 'N', 'S')} ${toDMS(lon, 'E', 'O')}`;
}

function translateOsmType(category?: string, type?: string): string {
  const key = `${category || ''}:${type || ''}`.toLowerCase();
  const map: Record<string, string> = {
    'natural:beach': 'Playa y borde costero',
    'natural:cliff': 'Acantilado costero',
    'natural:bay': 'Bahía o ensenada',
    'natural:water': 'Cuerpo de agua / humedal',
    'place:village': 'Localidad rural',
    'place:hamlet': 'Sector rural',
    'place:town': 'Ciudad / localidad urbana',
    'place:city': 'Ciudad',
    'place:suburb': 'Sector urbano',
    'place:neighbourhood': 'Sector / barrio',
    'leisure:park': 'Parque o área verde',
    'tourism:attraction': 'Atractivo turístico',
    'tourism:museum': 'Museo o espacio cultural',
    'amenity:place_of_worship': 'Templo o sitio patrimonial',
  };
  return map[key] || (type ? `Sector (${type})` : 'Localidad territorial');
}

function trimWords(text: string, maxChars: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxChars) return cleaned;
  const cut = cleaned.slice(0, maxChars);
  const lastPeriod = cut.lastIndexOf('.');
  if (lastPeriod > maxChars * 0.45) {
    return cut.slice(0, lastPeriod + 1);
  }
  return cut.trim() + '…';
}

function parseWikipediaSections(extract: string) {
  const lines = extract.split('\n');
  let currentSection = 'intro';
  const sections: Record<string, string[]> = { intro: [] };

  for (const line of lines) {
    const headingMatch = line.match(/^={2,4}\s*(.+?)\s*={2,4}$/);
    if (headingMatch) {
      currentSection = normalizeToken(headingMatch[1]);
      if (!sections[currentSection]) sections[currentSection] = [];
    } else if (line.trim()) {
      sections[currentSection].push(line.trim());
    }
  }

  const pickSection = (keys: string[]): string => {
    for (const k of keys) {
      for (const secKey of Object.keys(sections)) {
        if (secKey.includes(k) && sections[secKey].length > 0) {
          return sections[secKey].join(' ');
        }
      }
    }
    return '';
  };

  return {
    intro: (sections.intro || []).join(' '),
    history: pickSection(['historia', 'toponimia', 'origen', 'fundacion']),
    heritage: pickSection(['turismo', 'sitios de interes', 'patrimonio', 'cultura', 'atractivos', 'geografia', 'economia']),
  };
}

async function fetchNominatimPlace(locationName: string, geographyContext: string) {
  const cleanGeo = normalizeGeoStringForSearch(geographyContext);
  const queries = Array.from(
    new Set(
      [
        cleanGeo ? `${locationName}, ${cleanGeo}, Chile` : '',
        cleanGeo ? `${locationName}, ${cleanGeo}` : '',
        `${locationName}, Chile`,
        locationName,
      ].filter(Boolean)
    )
  );

  for (const q of queries) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&extratags=1&limit=3&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: OPEN_DATA_HEADERS });
      if (!res.ok) continue;
      const results = (await res.json()) as any[];
      if (Array.isArray(results) && results.length > 0) {
        return results[0];
      }
    } catch {
      // try next candidate query
    }
  }
  return null;
}

async function fetchWikipediaPageByTitle(title: string) {
  try {
    const url = `https://es.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages|info&explaintext=1&piprop=thumbnail&pithumbsize=1200&inprop=url&redirects=1&titles=${encodeURIComponent(title)}&format=json`;
    const res = await fetch(url, { headers: OPEN_DATA_HEADERS });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
    const page = pages[0] as any;
    if (!page || page.missing !== undefined) return null;
    return page;
  } catch {
    return null;
  }
}

async function fetchCommonsGeoPhotos(lat: number, lon: number): Promise<string[]> {
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}|${lon}&ggsradius=3500&ggsnamespace=6&ggslimit=6&prop=imageinfo&iiprop=url&iiurlwidth=1200&format=json`;
    const res = await fetch(url, { headers: OPEN_DATA_HEADERS });
    if (!res.ok) return [];
    const data = (await res.json()) as any;
    const pages = Object.values(data?.query?.pages || {}) as any[];
    return pages
      .map((p) => p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url)
      .filter(
        (u: unknown): u is string =>
          typeof u === 'string' && /\.(jpe?g|png|webp)(\?|$)/i.test(u)
      );
  } catch {
    return [];
  }
}

async function fetchElevationMeters(lat: number, lon: number): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lon}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const val = data?.elevation?.[0];
    return typeof val === 'number' ? Math.round(val) : null;
  } catch {
    return null;
  }
}

async function fetchWikidataSummary(wikidataId?: string): Promise<string | null> {
  if (!wikidataId) return null;
  try {
    const res = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(
        wikidataId
      )}&languages=es&props=descriptions&format=json`,
      { headers: OPEN_DATA_HEADERS }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    return data?.entities?.[wikidataId]?.descriptions?.es?.value || null;
  } catch {
    return null;
  }
}

async function researchLocationWithOpenData(locationName: string, geographyContext: string) {
  const osm = await fetchNominatimPlace(locationName, geographyContext);

  const lat = osm ? parseFloat(osm.lat) : -34.39;
  const lon = osm ? parseFloat(osm.lon) : -72.01;
  const address = osm?.address || {};
  const comuna =
    address.town ||
    address.city ||
    address.village ||
    address.municipality ||
    normalizeGeoStringForSearch(geographyContext).split(',')[0]?.trim() ||
    '';
  const provincia = address.county || '';
  const region = address.state || '';
  const country = address.country || 'Chile';

  const cleanName = osm?.name || locationName.trim();
  const fullGeography =
    osm?.display_name ||
    [cleanName, geographyContext.trim(), country].filter(Boolean).join(', ');
  const osmTypeLabel = translateOsmType(osm?.category, osm?.type);

  // Run nearby Wikipedia geosearch, Wikimedia Commons geotagged photos, elevation, and Wikidata in parallel
  const [nearbyWiki, commonsPhotos, elevationMeters, wikidataDesc] = await Promise.all([
    osm
      ? fetch(
          `https://es.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}&gsradius=12000&gslimit=6&format=json`,
          { headers: OPEN_DATA_HEADERS }
        )
          .then((r) => r.json() as Promise<any>)
          .then((d) => (Array.isArray(d?.query?.geosearch) ? d.query.geosearch : []))
          .catch(() => [])
      : Promise.resolve([]),
    osm ? fetchCommonsGeoPhotos(lat, lon) : Promise.resolve([]),
    osm ? fetchElevationMeters(lat, lon) : Promise.resolve(null),
    fetchWikidataSummary(osm?.extratags?.wikidata),
  ]);

  // Search Wikipedia by exact tag or name + comuna
  let wikiPage: any = null;
  let isExactLocationArticle = false;
  const osmWikiTag: string | undefined = osm?.extratags?.wikipedia;
  if (osmWikiTag && osmWikiTag.startsWith('es:')) {
    wikiPage = await fetchWikipediaPageByTitle(osmWikiTag.slice(3));
    isExactLocationArticle = Boolean(wikiPage);
  }

  const coreTokens = normalizeToken(cleanName)
    .split(' ')
    .filter((t) => t.length >= 4 && !['playa', 'sector', 'cerro', 'caleta', 'laguna'].includes(t));
  const matchToken = coreTokens[0] || normalizeToken(cleanName);

  if (!wikiPage) {
    try {
      const searchUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        `${cleanName} ${comuna}`
      )}&format=json&utf8=1`;
      const searchData = (await fetch(searchUrl, { headers: OPEN_DATA_HEADERS }).then((r) => r.json())) as any;
      const hits: any[] = searchData?.query?.search || [];
      const exactHit = hits.find((h) => normalizeToken(h.title).includes(matchToken));
      if (exactHit) {
        wikiPage = await fetchWikipediaPageByTitle(exactHit.title);
        isExactLocationArticle = Boolean(wikiPage);
      } else if (comuna) {
        const comunaHit = hits.find((h) =>
          normalizeToken(h.title).includes(normalizeToken(comuna))
        );
        if (comunaHit) {
          wikiPage = await fetchWikipediaPageByTitle(comunaHit.title);
        } else if (hits[0]) {
          wikiPage = await fetchWikipediaPageByTitle(hits[0].title);
        }
      } else if (hits[0]) {
        wikiPage = await fetchWikipediaPageByTitle(hits[0].title);
      }
    } catch {
      wikiPage = null;
    }
  }

  if (!wikiPage && nearbyWiki.length > 0) {
    wikiPage = await fetchWikipediaPageByTitle(nearbyWiki[0].title);
    if (normalizeToken(nearbyWiki[0].title).includes(matchToken)) {
      isExactLocationArticle = true;
    }
  }

  if (!osm && !wikiPage) {
    throw new Error('LOCATION_NOT_FOUND');
  }

  const extractText: string = wikiPage?.extract || '';
  const parsedSections = parseWikipediaSections(extractText);

  let specificMentions = '';
  if (!isExactLocationArticle && extractText && matchToken) {
    const sentences = extractText.split(/(?<=[.!?])\s+|\n+/);
    const matched = sentences.filter((s) => normalizeToken(s).includes(matchToken));
    if (matched.length > 0) {
      specificMentions = matched.slice(0, 3).join(' ');
    }
  }

  const summaryParts: string[] = [];
  if (isExactLocationArticle && parsedSections.intro) {
    summaryParts.push(trimWords(parsedSections.intro, 620));
  } else {
    if (specificMentions) {
      summaryParts.push(trimWords(specificMentions, 450));
    } else {
      summaryParts.push(
        `${cleanName} es un ${osmTypeLabel.toLowerCase()}${
          wikidataDesc ? ` (${wikidataDesc})` : ''
        } ubicado en ${comuna ? `la comuna de ${comuna}` : 'la zona'}${
          provincia ? `, ${provincia}` : ''
        }${region ? `, ${region}` : ''}.`
      );
    }
    if (parsedSections.intro) {
      summaryParts.push(trimWords(parsedSections.intro, 360));
    }
  }

  const history = parsedSections.history
    ? trimWords(parsedSections.history, 460)
    : `${cleanName} forma parte del territorio histórico de ${
        comuna || 'la zona central de Chile'
      }, georreferenciado en OpenStreetMap y archivos locales.`;

  const nearbyText =
    nearbyWiki.length > 0
      ? ` En el entorno cercano destacan ${nearbyWiki
          .slice(0, 3)
          .map(
            (n: any) =>
              `${n.title} (${n.dist < 1000 ? `${Math.round(n.dist)} m` : `${(n.dist / 1000).toFixed(1)} km`})`
          )
          .join(', ')}.`
      : '';

  const heritageAndTraditions = parsedSections.heritage
    ? trimWords(parsedSections.heritage, 420) + nearbyText
    : `${osmTypeLabel} situado en ${fullGeography}.${nearbyText}`;

  const elevLabel = elevationMeters !== null ? ` · Altitud ${elevationMeters} m s.n.m.` : '';

  const highlights: InfographicHighlight[] = [
    {
      label: osmTypeLabel,
      detail: `Coordenadas ${formatDMS(lat, lon)}${elevLabel}.`,
    },
    ...nearbyWiki
      .filter((n: any) => !normalizeToken(n.title).includes(matchToken))
      .slice(0, 2)
      .map((n: any) => ({
        label: n.title,
        detail: `Referencia cercana a ${
          n.dist < 1000 ? `${Math.round(n.dist)} metros` : `${(n.dist / 1000).toFixed(1)} km`
        }.`,
      })),
  ];

  const sources: GroundingSource[] = [];
  if (wikiPage?.fullurl) {
    sources.push({
      title: `${wikiPage.title} — Wikipedia`,
      uri: wikiPage.fullurl,
    });
  }
  if (osm) {
    sources.push({
      title: `${cleanName} — OpenStreetMap`,
      uri: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`,
    });
  }
  if (osm?.extratags?.wikidata) {
    sources.push({
      title: `Wikidata (${osm.extratags.wikidata})`,
      uri: `https://www.wikidata.org/wiki/${osm.extratags.wikidata}`,
    });
  }
  if (commonsPhotos.length > 0) {
    sources.push({
      title: `Fotografías geolocalizadas — Wikimedia Commons`,
      uri: `https://commons.wikimedia.org/wiki/Special:Nearby#/coord/${lat},${lon}`,
    });
  }

  const bestPhoto =
    (isExactLocationArticle && wikiPage?.thumbnail?.source) ||
    commonsPhotos[0] ||
    wikiPage?.thumbnail?.source ||
    null;

  return {
    cleanLocationName: cleanName,
    fullGeography,
    title:
      isExactLocationArticle && wikiPage?.title
        ? wikiPage.title
        : comuna && normalizeToken(cleanName) !== normalizeToken(comuna)
        ? `${cleanName}, ${comuna}`
        : cleanName,
    subtitle: `ANIDA Recuerdos • Cápsula de Memoria en ${cleanName}`,
    summary: summaryParts.join(' '),
    history,
    heritageAndTraditions,
    highlights: highlights.slice(0, 3),
    coordinatesLabel: `${formatDMS(lat, lon)}${elevLabel}`,
    latitude: lat,
    longitude: lon,
    defaultMemoryCaption: `Recuerdo guardado en ${cleanName}${comuna ? `, ${comuna}` : ''}.`,
    recommendedCoverImage: bestPhoto,
    sources,
    grounded: true,
    engine: 'openstreetmap-wikipedia-commons',
  };
}

// Curated Hidden Spots Guide (Managed from Backend Configurator)
const dbHiddenSpots: Record<string, any> = {
  'spot-pich-1': {
    id: 'spot-pich-1',
    capsuleId: 'pichilemu-042',
    name: 'Acantilados de Piedra Roja',
    category: 'Mirador secreto',
    description:
      'Sendero costero menos concurrido al sur de Punta de Lobos con vista limpia a los farellones donde rompe el oleaje de fondo.',
    photoTip:
      'Prueba una foto horizontal aprovechando la línea del horizonte con luz dorada.',
    bestTime: 'Atardecer (18:30 – 20:15)',
    imageUrl: '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
    gps: { lat: -34.4335, lng: -72.0360 },
  },
  'spot-pich-2': {
    id: 'spot-pich-2',
    capsuleId: 'pichilemu-042',
    name: 'Sendero Alto de Cipreses, Parque Ross',
    category: 'Bosque costero',
    description:
      'Rincón sombreado detrás del parque histórico donde el viento marino mueve las copas centenarias con aroma a pino y sal.',
    photoTip:
      'Ideal para retratos o encuadres verticales mirando hacia la salida al mar.',
    bestTime: 'Mañana o media tarde',
    imageUrl: '/src/assets/images/memory_vertical_pine_trail_1796841153467.jpg',
    gps: { lat: -34.3865, lng: -72.0118 },
  },
  'spot-pich-3': {
    id: 'spot-pich-3',
    capsuleId: 'pichilemu-042',
    name: 'Rincón de Botes en Infiernillo',
    category: 'Caleta tradicional',
    description:
      'Extremo sur de arena negra donde descansan los botes artesanales junto a roqueríos bajos y pozas de marea tranquila.',
    photoTip:
      'Las texturas de la madera y la arena oscura lucen genial en formato cuadrado.',
    bestTime: 'Primera hora de la mañana',
    imageUrl: '/src/assets/images/memory_square_beach_bonfire_1796841153842.jpg',
    gps: { lat: -34.3965, lng: -72.0240 },
  },
  'spot-cir-1': {
    id: 'spot-cir-1',
    capsuleId: 'ciruelos-015',
    name: 'Huella Antigua de Eucaliptos',
    category: 'Sendero rural',
    description:
      'Tramo de camino interior rodeado de cercos de madera rústica y sombra fresca lejos del tránsito principal.',
    photoTip:
      'Encuadra en vertical usando el túnel natural de árboles como guía visual.',
    bestTime: 'Tarde dorada (17:00 – 19:00)',
    imageUrl: '/src/assets/images/memory_vertical_pine_trail_1796841153467.jpg',
    gps: { lat: -34.4115, lng: -71.9265 },
  },
  'spot-cir-2': {
    id: 'spot-cir-2',
    capsuleId: 'ciruelos-015',
    name: 'Loma del Secano Sur',
    category: 'Panorámica campesina',
    description:
      'Alto natural desde donde se observan las lomas onduladas del secano costero, techos de teja chilena y cielos despejados.',
    photoTip:
      'Lleva algo para compartir y toma un plano cenital o abierto hacia los cerros.',
    bestTime: 'Media tarde',
    imageUrl: '/src/assets/images/ciruelos_iglesia_rural_1796838161985.jpg',
    gps: { lat: -34.429, lng: -71.8945 },
  },
  'spot-pan-1': {
    id: 'spot-pan-1',
    capsuleId: 'panul-008',
    name: 'Veta de Greda Blanca en Quebrada Alta',
    category: 'Patrimonio alfarero',
    description:
      'Sector alto del entorno rural donde tradicionalmente las familias loceras reconocen y recolectan la arcilla clara de Pañul.',
    photoTip:
      'Captura el contraste entre el suelo mineral claro y el verde de los espinos.',
    bestTime: 'Mañana despejada',
    imageUrl: '/src/assets/images/panul_alfareria_greda_1796838163492.jpg',
    gps: { lat: -34.3745, lng: -71.852 },
  },
  'spot-cah-1': {
    id: 'spot-cah-1',
    capsuleId: 'cahuil-022',
    name: 'Pasarela Silenciosa del Humedal',
    category: 'Avifauna y espejos de agua',
    description:
      'Punto apartado sobre el estero donde al amanecer el agua queda como espejo y se avistan cisnes de cuello negro y garzas.',
    photoTip:
      'Mantén silencio y aprovecha el reflejo perfecto del cielo sobre la laguna.',
    bestTime: 'Amanecer (07:30 – 09:30)',
    imageUrl: '/src/assets/images/cahuil_salinas_estuario_1796838163404.jpg',
    gps: { lat: -34.4755, lng: -72.0058 },
  },
};

let dbCategories = [
  {
    label: 'Mirador',
    category: 'Mirador secreto',
    bestTime: 'Atardecer (18:30 – 20:15)',
    photoTip: 'Aprovecha tomas horizontales con el horizonte despejado al ocaso.',
  },
  {
    label: 'Playa / Caleta',
    category: 'Caleta tradicional',
    bestTime: 'Mañana o atardecer',
    photoTip: 'Captura la espuma del mar contrastando con rocas o botes.',
  },
  {
    label: 'Bosque / Sendero',
    category: 'Bosque y senderos',
    bestTime: 'Media tarde (16:00 – 18:00)',
    photoTip: 'Encuadra en vertical siguiendo la fuga natural de los árboles.',
  },
  {
    label: 'Patrimonio',
    category: 'Patrimonio histórico',
    bestTime: 'Luz suave de media mañana',
    photoTip: 'Destaca detalles arquitectónicos, madera, tejas o adobe.',
  },
  {
    label: 'Humedal',
    category: 'Avifauna y espejos de agua',
    bestTime: 'Amanecer (07:30 – 09:30)',
    photoTip: 'Busca reflejos en el agua quieta a primera hora del día.',
  },
  {
    label: 'Artesanía',
    category: 'Tradición y artesanía',
    bestTime: 'Todo el día',
    photoTip: 'Primer plano a texturas, piezas y taller local.',
  },
];

const CAPSULES_FILE = path.resolve(process.cwd(), '.anida-capsules.json');
const SPOTS_FILE = path.resolve(process.cwd(), '.anida-spots.json');
const CATEGORIES_FILE = path.resolve(process.cwd(), '.anida-categories.json');
const VISITORS_FILE = path.resolve(process.cwd(), '.anida-visitors.json');

interface PersistedVisitorProfile {
  visitorId: string;
  name: string;
  email: string;
  phone?: string;
  originCity?: string;
  visitorType: 'guia_visitante' | 'comprador_album';
  albumCode?: string;
  capsuleId: string;
  visitedSpotIds: string[];
  registeredAt: string;
  updatedAt: string;
}

let dbVisitors: PersistedVisitorProfile[] = [];

function loadPersistedRecords() {
  try {
    if (fs.existsSync(CAPSULES_FILE)) {
      const raw = fs.readFileSync(CAPSULES_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        Object.keys(dbCapsules).forEach((k) => delete dbCapsules[k]);
        Object.assign(dbCapsules, parsed);
      }
    }
  } catch {
    // keep default seed capsules
  }
  try {
    if (fs.existsSync(SPOTS_FILE)) {
      const raw = fs.readFileSync(SPOTS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.keys(dbHiddenSpots).forEach((k) => delete dbHiddenSpots[k]);
        Object.assign(dbHiddenSpots, parsed);
      }
    }
  } catch {
    // keep default seed spots
  }
  try {
    if (fs.existsSync(CATEGORIES_FILE)) {
      const raw = fs.readFileSync(CATEGORIES_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        dbCategories = parsed;
      }
    }
  } catch {
    // keep default categories
  }
  try {
    if (fs.existsSync(VISITORS_FILE)) {
      const raw = fs.readFileSync(VISITORS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        dbVisitors = parsed.map((v: any) => ({
          ...v,
          visitorType:
            v?.visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante',
        }));
      }
    }
  } catch {
    // keep empty visitors list
  }
}

function persistCapsulesState() {
  try {
    fs.writeFileSync(CAPSULES_FILE, JSON.stringify(dbCapsules, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
}

function persistSpotsState() {
  try {
    fs.writeFileSync(SPOTS_FILE, JSON.stringify(dbHiddenSpots, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
}

function persistVisitorsState() {
  try {
    fs.writeFileSync(VISITORS_FILE, JSON.stringify(dbVisitors, null, 2), 'utf-8');
  } catch {
    // ignore read-only fs
  }
}

loadPersistedRecords();

// API Endpoints
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, backend: 'express', dbBound: true });
});

app.get('/api/bootstrap', (_req, res) => {
  res.json({
    ok: true,
    backend: 'express',
    dbBound: true,
    capsules: Object.values(dbCapsules),
    hiddenSpots: Object.values(dbHiddenSpots),
  });
});

app.get('/api/capsules', (_req, res) => {
  res.json(Object.values(dbCapsules));
});

app.post('/api/capsules', (req, res) => {
  const newCap = req.body;
  if (!newCap.id || !newCap.locationName) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  dbCapsules[newCap.id] = newCap;
  persistCapsulesState();
  res.json({ success: true, capsule: newCap });
});

app.delete('/api/capsules/:id', (req, res) => {
  const { id } = req.params;
  if (dbCapsules[id]) {
    delete dbCapsules[id];
    persistCapsulesState();
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Capsule not found' });
});

// Spot Categories API
app.get('/api/spot-categories', (_req, res) => {
  res.json(dbCategories);
});

app.post('/api/spot-categories', (req, res) => {
  const cat = req.body;
  if (!cat || !cat.category || !cat.label) {
    return res.status(400).json({ error: 'Missing category or label' });
  }
  const existsIdx = dbCategories.findIndex((c) => c.category === cat.category);
  if (existsIdx >= 0) {
    dbCategories[existsIdx] = cat;
  } else {
    dbCategories.push(cat);
  }
  try {
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(dbCategories, null, 2), 'utf-8');
  } catch {}
  res.json({ success: true, categories: dbCategories });
});

app.delete('/api/spot-categories/:category', (req, res) => {
  const catName = decodeURIComponent(req.params.category);
  dbCategories = dbCategories.filter((c) => c.category !== catName);
  try {
    fs.writeFileSync(CATEGORIES_FILE, JSON.stringify(dbCategories, null, 2), 'utf-8');
  } catch {}
  res.json({ success: true, categories: dbCategories });
});

// Hidden Spots Guide API (Backend Configurator -> Frontend Mini Guide)
app.get('/api/hidden-spots', (req, res) => {
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : '';
  const all = Object.values(dbHiddenSpots);
  if (capsuleId) {
    return res.json(all.filter((s) => s.capsuleId === capsuleId));
  }
  res.json(all);
});

app.post('/api/hidden-spots', (req, res) => {
  const spot = req.body;
  if (!spot || !spot.name || !spot.capsuleId) {
    return res.status(400).json({ error: 'Nombre y sector obligatorios.' });
  }
  const id = spot.id || `spot-${Date.now()}`;
  const existing = dbHiddenSpots[id];
  const saved = {
    ...(existing || {}),
    ...spot,
    id,
    category: spot.category || 'Rincón oculto',
    description: spot.description || '',
    photoTip: spot.photoTip || '',
    imageUrl:
      spot.imageUrl ||
      dbCapsules[spot.capsuleId]?.coverImage ||
      '/src/assets/images/pichilemu_punta_lobos_1796838162273.jpg',
    gps: spot.gps || {
      lat: dbCapsules[spot.capsuleId]?.infographic?.latitude || -34.39,
      lng: dbCapsules[spot.capsuleId]?.infographic?.longitude || -72.01,
    },
    checkinsCount:
      typeof spot.checkinsCount === 'number'
        ? spot.checkinsCount
        : existing?.checkinsCount ?? 0,
    recentCheckins: Array.isArray(spot.recentCheckins)
      ? spot.recentCheckins
      : existing?.recentCheckins ?? [],
  };
  dbHiddenSpots[id] = saved;
  persistSpotsState();
  res.json({ success: true, spot: saved });
});

app.post('/api/hidden-spots/:id/checkin', (req, res) => {
  const { id } = req.params;
  const existing = dbHiddenSpots[id];
  if (!existing) {
    return res.status(404).json({ error: 'Rincón no encontrado' });
  }
  const incomingVisitorId =
    typeof req.body?.visitorId === 'string' ? req.body.visitorId.trim() : '';
  const incomingEmail =
    typeof req.body?.visitorEmail === 'string' ? req.body.visitorEmail.trim().toLowerCase() : '';

  const matchedVisitor = dbVisitors.find(
    (v) =>
      (incomingEmail && v.email.toLowerCase() === incomingEmail) ||
      (incomingVisitorId && v.visitorId === incomingVisitorId)
  );

  if (matchedVisitor) {
    if (!matchedVisitor.visitedSpotIds.includes(id)) {
      matchedVisitor.visitedSpotIds = [...matchedVisitor.visitedSpotIds, id];
    }
    matchedVisitor.updatedAt = new Date().toISOString();
    persistVisitorsState();
  }

  const rawLabel =
    typeof req.body?.visitorLabel === 'string' && req.body.visitorLabel.trim()
      ? req.body.visitorLabel.trim()
      : '';

  const effectiveVisitorType: 'guia_visitante' | 'comprador_album' =
    req.body?.visitorType === 'comprador_album' || matchedVisitor?.visitorType === 'comprador_album'
      ? 'comprador_album'
      : 'guia_visitante';

  const visitorLabel =
    rawLabel && rawLabel !== 'Visitante QR'
      ? rawLabel
      : matchedVisitor
      ? matchedVisitor.originCity
        ? `${matchedVisitor.name} (${matchedVisitor.originCity})`
        : matchedVisitor.name
      : 'Visitante QR';

  const nextCount = (existing.checkinsCount || 0) + 1;
  const entry = {
    id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    visitorLabel,
    visitorType: effectiveVisitorType,
  };
  const nextRecent = [entry, ...(existing.recentCheckins || [])].slice(0, 30);
  const updated = {
    ...existing,
    checkinsCount: nextCount,
    recentCheckins: nextRecent,
  };
  dbHiddenSpots[id] = updated;
  persistSpotsState();
  res.json({ success: true, spot: updated, entry, visitor: matchedVisitor || null });
});

// Registered Guide / Passport Visitors API
app.get('/api/guide-visitors', (req, res) => {
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : '';
  const visitorType = typeof req.query.visitorType === 'string' ? req.query.visitorType : '';
  const byCapsule = dbVisitors.filter((v) => !capsuleId || v.capsuleId === capsuleId);
  const visitors = byCapsule
    .filter((v) => !visitorType || v.visitorType === visitorType)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  res.json({
    visitors,
    totalVisitors: visitors.length,
    guideOnlyVisitorsCount: byCapsule.filter((v) => v.visitorType !== 'comprador_album').length,
    albumBuyersCount: byCapsule.filter((v) => v.visitorType === 'comprador_album').length,
  });
});

app.post('/api/guide-visitors', (req, res) => {
  const {
    visitorId,
    name,
    email,
    phone,
    originCity,
    visitorType,
    albumCode,
    capsuleId,
    visitedSpotIds,
  } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanCity = typeof originCity === 'string' ? originCity.trim() : '';
  const cleanType: 'guia_visitante' | 'comprador_album' =
    visitorType === 'comprador_album' ? 'comprador_album' : 'guia_visitante';
  const cleanAlbumCode =
    cleanType === 'comprador_album' && typeof albumCode === 'string' ? albumCode.trim().toUpperCase() : '';
  const cleanCapsuleId = typeof capsuleId === 'string' && capsuleId.trim() ? capsuleId.trim() : 'pichilemu-042';
  const incomingSpots = Array.isArray(visitedSpotIds)
    ? visitedSpotIds.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
    : [];

  if (!cleanName) {
    return res.status(400).json({ error: 'El nombre es obligatorio para registrar tu pasaporte.' });
  }
  if (!cleanEmail && !cleanPhone) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico o número de WhatsApp.' });
  }

  const nowIso = new Date().toISOString();
  const cleanVisitorId =
    typeof visitorId === 'string' && visitorId.trim()
      ? visitorId.trim()
      : `vis-${Date.now().toString(36)}`;

  const existingIdx = dbVisitors.findIndex(
    (v) =>
      (cleanEmail && v.email.toLowerCase() === cleanEmail) ||
      v.visitorId === cleanVisitorId
  );

  let savedProfile: PersistedVisitorProfile;
  if (existingIdx >= 0) {
    const prev = dbVisitors[existingIdx];
    savedProfile = {
      ...prev,
      visitorId: prev.visitorId || cleanVisitorId,
      name: cleanName,
      email: cleanEmail || prev.email,
      phone: cleanPhone || prev.phone,
      originCity: cleanCity || prev.originCity,
      visitorType: cleanType,
      albumCode: cleanType === 'comprador_album' ? cleanAlbumCode || prev.albumCode : undefined,
      capsuleId: cleanCapsuleId,
      visitedSpotIds: Array.from(new Set([...(prev.visitedSpotIds || []), ...incomingSpots])),
      updatedAt: nowIso,
    };
    dbVisitors[existingIdx] = savedProfile;
  } else {
    savedProfile = {
      visitorId: cleanVisitorId,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || undefined,
      originCity: cleanCity || undefined,
      visitorType: cleanType,
      albumCode: cleanAlbumCode || undefined,
      capsuleId: cleanCapsuleId,
      visitedSpotIds: Array.from(new Set(incomingSpots)),
      registeredAt: nowIso,
      updatedAt: nowIso,
    };
    dbVisitors.unshift(savedProfile);
  }

  persistVisitorsState();
  res.json({ success: true, profile: savedProfile });
});

app.delete('/api/hidden-spots/:id', (req, res) => {
  const { id } = req.params;
  if (dbHiddenSpots[id]) {
    delete dbHiddenSpots[id];
    persistSpotsState();
    return res.json({ success: true });
  }
  res.status(404).json({ error: 'Spot not found' });
});

// Helper for distance calculations
function computeSpotDistanceKm(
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

// Reverse Geocoding & Auto-Discovery Endpoint for Curated Hidden Spots
app.get('/api/geocode/spot-lookup', async (req, res) => {
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : '';

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Coordenadas inválidas (lat, lng).' });
  }

  const targetCap = capsuleId ? dbCapsules[capsuleId] : null;
  const sectorName = targetCap?.locationName || 'este sector';

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&extratags=1&namedetails=1&lat=${lat}&lon=${lng}`;
    const osmRes = await fetch(url, { headers: OPEN_DATA_HEADERS });
    const data = osmRes.ok ? ((await osmRes.json()) as any) : null;
    const addr = data?.address || {};

    let detectedName = '';
    let detectedCategory = 'Mirador panorámico';
    let detectedDescription = '';
    let detectedPhotoTip = '';
    let detectedBestTime = 'Atardecer dorado';

    // 1. Proximity check with known landmarks/memories in the current capsule
    if (targetCap && Array.isArray(targetCap.memories)) {
      for (const mem of targetCap.memories) {
        if (mem.gps && Number.isFinite(mem.gps.lat) && Number.isFinite(mem.gps.lng)) {
          const dKm = computeSpotDistanceKm(
            { lat, lng },
            { lat: mem.gps.lat, lng: mem.gps.lng }
          );
          if (dKm < 0.28) {
            detectedName = mem.location || mem.caption.split('.')[0];
            break;
          }
        }
      }
    }

    // 2. Extract best informative name from OSM reverse data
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
      } else if (addr.hamlet && addr.road) {
        detectedName = `${addr.hamlet} (${addr.road})`;
      } else if (addr.neighbourhood) {
        detectedName = `Sector ${addr.neighbourhood}`;
      } else if (addr.hamlet) {
        detectedName = `Sector ${addr.hamlet}`;
      } else if (addr.road) {
        detectedName = `${addr.road}`;
      } else if (addr.village) {
        detectedName = `Sector ${addr.village}`;
      } else if (townOrCity) {
        detectedName = `Mirador de ${townOrCity}`;
      } else {
        detectedName = `Rincón en ${sectorName}`;
      }
    }

    // 3. Infer category, descriptive draft, and photography tip
    const combinedSignals = `${data?.category || ''} ${data?.type || ''} ${data?.addresstype || ''} ${detectedName} ${addr.tourism || ''} ${addr.natural || ''}`.toLowerCase();

    if (
      combinedSignals.includes('viewpoint') ||
      combinedSignals.includes('mirador') ||
      combinedSignals.includes('morros') ||
      combinedSignals.includes('puntilla')
    ) {
      detectedCategory = 'Mirador panorámico';
      detectedDescription = `Punto panorámico con vista limpia al paisaje y al horizonte, ideal para disfrutar de la tranquilidad.`;
      detectedPhotoTip = 'Aprovecha tomas horizontales con la luz cálida del ocaso.';
      detectedBestTime = 'Atardecer (18:30 – 20:30)';
    } else if (
      combinedSignals.includes('beach') ||
      combinedSignals.includes('playa') ||
      combinedSignals.includes('coast') ||
      combinedSignals.includes('costa') ||
      combinedSignals.includes('surf')
    ) {
      detectedCategory = 'Playa y roqueríos';
      detectedDescription = `Espacio costero con brisa marina y rompiente, donde se percibe la fuerza natural del océano Pacífico.`;
      detectedPhotoTip = 'Captura el contraste de la espuma del mar con la arena oscura.';
      detectedBestTime = 'Mañana o atardecer';
    } else if (
      combinedSignals.includes('park') ||
      combinedSignals.includes('parque') ||
      combinedSignals.includes('forest') ||
      combinedSignals.includes('bosque') ||
      combinedSignals.includes('tree') ||
      combinedSignals.includes('wood')
    ) {
      detectedCategory = 'Bosque y senderos';
      detectedDescription = `Entorno arbolado con senderos sombreados, aromas a pino y eucalipto, y senderos para caminar con calma.`;
      detectedPhotoTip = 'Usa encuadres verticales buscando la fuga de los árboles hacia el cielo.';
      detectedBestTime = 'Media tarde (16:00 – 18:00)';
    } else if (
      combinedSignals.includes('historic') ||
      combinedSignals.includes('memorial') ||
      combinedSignals.includes('monument') ||
      combinedSignals.includes('iglesia') ||
      combinedSignals.includes('adobe')
    ) {
      detectedCategory = 'Patrimonio histórico';
      detectedDescription = `Sitio con valor patrimonial y memoria viva que conecta con las raíces e historia tradicional del sector.`;
      detectedPhotoTip = 'Fotografía detalles arquitectónicos y texturas de materiales nobles.';
      detectedBestTime = 'Luz suave de media mañana';
    } else if (
      combinedSignals.includes('craft') ||
      combinedSignals.includes('greda') ||
      combinedSignals.includes('alfarer') ||
      combinedSignals.includes('taller')
    ) {
      detectedCategory = 'Tradición y artesanía';
      detectedDescription = `Rincón de identidad campesina y artesanal donde se preservan técnicas transmitidas de generación en generación.`;
      detectedPhotoTip = 'Primer plano a las manos y piezas en elaboración.';
      detectedBestTime = 'Todo el día';
    } else if (
      combinedSignals.includes('salina') ||
      combinedSignals.includes('humedal') ||
      combinedSignals.includes('estuario') ||
      combinedSignals.includes('water')
    ) {
      detectedCategory = 'Humedal y salinas';
      detectedDescription = `Entorno acuático de biodiversidad única, espejos de agua donde reposan aves migratorias y salineros locales.`;
      detectedPhotoTip = 'Busca los reflejos en el agua quieta a primera hora.';
      detectedBestTime = 'Amanecer temprano (07:30 – 09:30)';
    } else if (
      combinedSignals.includes('pedestrian') ||
      combinedSignals.includes('path') ||
      combinedSignals.includes('trail') ||
      combinedSignals.includes('sendero')
    ) {
      detectedCategory = 'Paseo peatonal';
      detectedDescription = `Paseo relajado para recorrer a pie, descubriendo vistas cotidianas y rincones poco transitados.`;
      detectedPhotoTip = 'Toma en perspectiva guiada por la huella del sendero.';
      detectedBestTime = 'Tarde dorada';
    } else {
      detectedCategory = 'Rincón secreto';
      detectedDescription = `Lugar auténtico recomendado en ${sectorName} para descubrir facetas menos conocidas de la zona.`;
      detectedPhotoTip = 'Composición abierta mostrando el entorno natural.';
      detectedBestTime = 'Media tarde';
    }

    res.json({
      success: true,
      name: detectedName,
      category: detectedCategory,
      description: detectedDescription,
      photoTip: detectedPhotoTip,
      bestTime: detectedBestTime,
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      osmType: data?.type || null,
      road: addr.road || null,
      sector: addr.neighbourhood || addr.hamlet || addr.town || sectorName,
    });
  } catch (err: any) {
    res.json({
      success: true,
      name: `Rincón en ${sectorName}`,
      category: 'Mirador panorámico',
      description: `Rincón sugerido ubicado en ${sectorName} para enriquecer la mini guía.`,
      photoTip: 'Toma panorámica con luz de atardecer.',
      bestTime: 'Atardecer',
      lat: Number(lat.toFixed(6)),
      lng: Number(lng.toFixed(6)),
      sector: sectorName,
    });
  }
});

// Forward Place Search for Visual Hidden Spot Map Picker
app.get('/api/geocode/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : '';
  if (!q) {
    return res.status(400).json({ error: 'Consulta vacía.' });
  }

  const targetCap = capsuleId ? dbCapsules[capsuleId] : null;
  const contextName = targetCap?.locationName || '';
  const fullQuery =
    contextName && !q.toLowerCase().includes(contextName.toLowerCase())
      ? `${q}, ${contextName}, Chile`
      : `${q}, Chile`;

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(
      fullQuery
    )}`;
    const osmRes = await fetch(url, { headers: OPEN_DATA_HEADERS });
    let results = osmRes.ok ? ((await osmRes.json()) as any[]) : [];

    // Fallback without sector constraint if zero hits
    if ((!Array.isArray(results) || results.length === 0) && contextName) {
      const fallbackUrl = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&q=${encodeURIComponent(
        q
      )}`;
      const fbRes = await fetch(fallbackUrl, { headers: OPEN_DATA_HEADERS });
      results = fbRes.ok ? ((await fbRes.json()) as any[]) : [];
    }

    const mapped = (Array.isArray(results) ? results : []).map((r) => ({
      name: r.name || String(r.display_name || '').split(',')[0] || q,
      displayName: r.display_name || q,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
      type: r.type || r.category || '',
    }));

    res.json({ results: mapped.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng)) });
  } catch {
    res.json({ results: [] });
  }
});

// =============================================================================
// TOURISM ANALYTICS, USER TRACKING & MAGNET ORIGIN GEOLOCATION
// =============================================================================
const CHILE_CITY_COORDS: Record<
  string,
  { city: string; region: string; country: string; gps: { lat: number; lng: number } }
> = {
  santiago: {
    city: 'Santiago (RM)',
    region: 'Región Metropolitana',
    country: 'Chile',
    gps: { lat: -33.4489, lng: -70.6693 },
  },
  providencia: {
    city: 'Providencia, Santiago',
    region: 'Región Metropolitana',
    country: 'Chile',
    gps: { lat: -33.4288, lng: -70.611 },
  },
  vina: {
    city: 'Viña del Mar',
    region: 'Valparaíso',
    country: 'Chile',
    gps: { lat: -33.0153, lng: -71.55 },
  },
  valparaiso: {
    city: 'Valparaíso',
    region: 'Valparaíso',
    country: 'Chile',
    gps: { lat: -33.0472, lng: -71.6127 },
  },
  rancagua: {
    city: 'Rancagua',
    region: "O'Higgins",
    country: 'Chile',
    gps: { lat: -34.1708, lng: -70.7444 },
  },
  san_fernando: {
    city: 'San Fernando',
    region: "O'Higgins",
    country: 'Chile',
    gps: { lat: -34.5844, lng: -70.9889 },
  },
  concepcion: {
    city: 'Concepción',
    region: 'Biobío',
    country: 'Chile',
    gps: { lat: -36.8201, lng: -73.0444 },
  },
  talca: {
    city: 'Talca',
    region: 'Maule',
    country: 'Chile',
    gps: { lat: -35.4264, lng: -71.6554 },
  },
  valdivia: {
    city: 'Valdivia',
    region: 'Los Ríos',
    country: 'Chile',
    gps: { lat: -39.8142, lng: -73.2459 },
  },
  mendoza: {
    city: 'Mendoza',
    region: 'Mendoza',
    country: 'Argentina',
    gps: { lat: -32.8895, lng: -68.8458 },
  },
  buenos_aires: {
    city: 'Buenos Aires',
    region: 'CABA',
    country: 'Argentina',
    gps: { lat: -34.6037, lng: -58.3816 },
  },
};

interface MagnetTrackerEntry {
  magnetUnitId: string;
  capsuleId: string;
  code: string;
  homeCity: string;
  homeRegion: string;
  homeCountry: string;
  homeGps: { lat: number; lng: number };
  source: 'gps' | 'manual' | 'estimated';
  scans: number;
  clicks?: number;
  shares: number;
  lastActiveAt: string;
}

interface AnalyticsState {
  sectorStats: Record<
    string,
    { scans: number; clicks?: number; uniqueVisitors: number; spotViews: number; shares: number }
  >;
  spotStats: Record<string, { views: number; memoriesCreated: number }>;
  magnetUnits: MagnetTrackerEntry[];
  dailyTrend: Array<{ date: string; label: string; scans: number; clicks?: number; uploads: number; shares: number }>;
  seenVisitors: Record<string, string[]>;
}

const ANALYTICS_FILE = path.resolve(process.cwd(), '.anida-analytics.json');

function buildInitialDailyTrend() {
  const baseScans = [18, 22, 19, 25, 31, 42, 48, 36, 29, 34, 41, 53, 61, 44];
  const baseUploads = [4, 6, 5, 8, 9, 14, 17, 11, 8, 10, 12, 16, 19, 13];
  const baseShares = [2, 3, 2, 4, 5, 8, 11, 6, 5, 7, 8, 12, 14, 9];
  const days: Array<{ date: string; label: string; scans: number; uploads: number; shares: number }> = [];
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
    const idx = 13 - i;
    days.push({
      date: iso,
      label,
      scans: baseScans[idx],
      uploads: baseUploads[idx],
      shares: baseShares[idx],
    });
  }
  return days;
}

function createSeedAnalyticsState(): AnalyticsState {
  const now = Date.now();
  const h = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
  return {
    sectorStats: {
      'pichilemu-042': { scans: 214, uniqueVisitors: 128, spotViews: 96, shares: 47 },
      'cahuil-022': { scans: 132, uniqueVisitors: 84, spotViews: 58, shares: 29 },
      'ciruelos-015': { scans: 74, uniqueVisitors: 49, spotViews: 37, shares: 16 },
      'panul-008': { scans: 58, uniqueVisitors: 39, spotViews: 26, shares: 11 },
      '4medio-108': { scans: 89, uniqueVisitors: 54, spotViews: 4, shares: 21 },
    },
    spotStats: {
      'spot-pich-1': { views: 54, memoriesCreated: 18 },
      'spot-pich-2': { views: 27, memoriesCreated: 9 },
      'spot-pich-3': { views: 15, memoriesCreated: 6 },
      'spot-cah-1': { views: 58, memoriesCreated: 21 },
      'spot-cir-1': { views: 22, memoriesCreated: 8 },
      'spot-cir-2': { views: 15, memoriesCreated: 5 },
      'spot-pan-1': { views: 26, memoriesCreated: 9 },
    },
    magnetUnits: [
      {
        magnetUnitId: 'unit-pich-042-a',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042',
        homeCity: 'Santiago (RM)',
        homeRegion: 'Región Metropolitana',
        homeCountry: 'Chile',
        homeGps: { lat: -33.4489, lng: -70.6693 },
        source: 'gps',
        scans: 68,
        shares: 17,
        lastActiveAt: h(1.5),
      },
      {
        magnetUnitId: 'unit-pich-042-b',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042-B',
        homeCity: 'Viña del Mar',
        homeRegion: 'Valparaíso',
        homeCountry: 'Chile',
        homeGps: { lat: -33.0153, lng: -71.55 },
        source: 'manual',
        scans: 52,
        shares: 12,
        lastActiveAt: h(4),
      },
      {
        magnetUnitId: 'unit-pich-042-c',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042-C',
        homeCity: 'Concepción',
        homeRegion: 'Biobío',
        homeCountry: 'Chile',
        homeGps: { lat: -36.8201, lng: -73.0444 },
        source: 'gps',
        scans: 49,
        shares: 10,
        lastActiveAt: h(8),
      },
      {
        magnetUnitId: 'unit-pich-042-d',
        capsuleId: 'pichilemu-042',
        code: 'PICH-042-D',
        homeCity: 'Mendoza',
        homeRegion: 'Mendoza',
        homeCountry: 'Argentina',
        homeGps: { lat: -32.8895, lng: -68.8458 },
        source: 'estimated',
        scans: 45,
        shares: 8,
        lastActiveAt: h(19),
      },
      {
        magnetUnitId: 'unit-cah-022-a',
        capsuleId: 'cahuil-022',
        code: 'CAH-022',
        homeCity: 'Providencia, Santiago',
        homeRegion: 'Región Metropolitana',
        homeCountry: 'Chile',
        homeGps: { lat: -33.4288, lng: -70.611 },
        source: 'gps',
        scans: 74,
        shares: 18,
        lastActiveAt: h(2.2),
      },
      {
        magnetUnitId: 'unit-cah-022-b',
        capsuleId: 'cahuil-022',
        code: 'CAH-022-B',
        homeCity: 'Rancagua',
        homeRegion: "O'Higgins",
        homeCountry: 'Chile',
        homeGps: { lat: -34.1708, lng: -70.7444 },
        source: 'manual',
        scans: 58,
        shares: 11,
        lastActiveAt: h(11),
      },
      {
        magnetUnitId: 'unit-cir-015-a',
        capsuleId: 'ciruelos-015',
        code: 'CIR-015',
        homeCity: 'San Fernando',
        homeRegion: "O'Higgins",
        homeCountry: 'Chile',
        homeGps: { lat: -34.5844, lng: -70.9889 },
        source: 'gps',
        scans: 44,
        shares: 9,
        lastActiveAt: h(6),
      },
      {
        magnetUnitId: 'unit-cir-015-b',
        capsuleId: 'ciruelos-015',
        code: 'CIR-015-B',
        homeCity: 'Talca',
        homeRegion: 'Maule',
        homeCountry: 'Chile',
        homeGps: { lat: -35.4264, lng: -71.6554 },
        source: 'estimated',
        scans: 30,
        shares: 7,
        lastActiveAt: h(26),
      },
      {
        magnetUnitId: 'unit-pan-008-a',
        capsuleId: 'panul-008',
        code: 'PAN-008',
        homeCity: 'Valparaíso',
        homeRegion: 'Valparaíso',
        homeCountry: 'Chile',
        homeGps: { lat: -33.0472, lng: -71.6127 },
        source: 'manual',
        scans: 58,
        shares: 11,
        lastActiveAt: h(9),
      },
      {
        magnetUnitId: 'unit-4med-108-a',
        capsuleId: '4medio-108',
        code: '4MED-2026',
        homeCity: 'Santiago (RM)',
        homeRegion: 'Región Metropolitana',
        homeCountry: 'Chile',
        homeGps: { lat: -33.4489, lng: -70.6693 },
        source: 'gps',
        scans: 89,
        shares: 21,
        lastActiveAt: h(0.8),
      },
    ],
    dailyTrend: buildInitialDailyTrend(),
    seenVisitors: {},
  };
}

function loadAnalyticsState(): AnalyticsState {
  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const raw = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sectorStats && Array.isArray(parsed.magnetUnits)) {
        return parsed as AnalyticsState;
      }
    }
  } catch {
    // ignore read failure and fall back to seed
  }
  return createSeedAnalyticsState();
}

const dbAnalytics: AnalyticsState = loadAnalyticsState();

function persistAnalyticsState() {
  try {
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(dbAnalytics, null, 2), 'utf-8');
  } catch {
    // safe fallback to in-memory if filesystem is read-only
  }
}

function ensureDailyTodayBucket() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const existing = dbAnalytics.dailyTrend.find((d) => d.date === todayIso);
  if (existing) return existing;
  const label = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
  const bucket = { date: todayIso, label, scans: 0, clicks: 0, uploads: 0, shares: 0 };
  dbAnalytics.dailyTrend.push(bucket);
  if (dbAnalytics.dailyTrend.length > 14) {
    dbAnalytics.dailyTrend = dbAnalytics.dailyTrend.slice(-14);
  }
  return bucket;
}

function resolveCityEntry(cityInput?: string) {
  if (!cityInput) return null;
  const norm = normalizeToken(cityInput);
  for (const [key, val] of Object.entries(CHILE_CITY_COORDS)) {
    if (norm.includes(key.replace('_', ' ')) || norm.includes(normalizeToken(val.city))) {
      return val;
    }
  }
  return null;
}

async function reverseGeocodeHomeLocation(lat: number, lng: number) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: OPEN_DATA_HEADERS });
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const addr = data?.address || {};
    const city =
      addr.city || addr.town || addr.village || addr.municipality || addr.suburb || 'Ubicación registrada';
    const region = addr.state || addr.region || 'Chile';
    const country = addr.country || 'Chile';
    return { city, region, country };
  } catch {
    return null;
  }
}

function buildAnalyticsSummary(filterCapsuleId?: string) {
  const capsulesList = Object.values(dbCapsules).filter(
    (c) => !filterCapsuleId || c.id === filterCapsuleId
  );

  const sectorRows = capsulesList
    .map((cap) => {
      const stat = dbAnalytics.sectorStats[cap.id] || {
        scans: 0,
        clicks: 0,
        uniqueVisitors: 0,
        spotViews: 0,
        shares: 0,
      };
      const spotsForSector = Object.values(dbHiddenSpots).filter((s) => s.capsuleId === cap.id);
      const unitsForSector = dbAnalytics.magnetUnits.filter((u) => u.capsuleId === cap.id);
      const topUnit = [...unitsForSector].sort((a, b) => b.scans - a.scans)[0];
      const engagementBase = Math.max(stat.scans, 1);
      const engagementRate = Math.min(
        100,
        Math.round(((stat.shares + stat.spotViews + (stat.clicks || 0) + cap.memories.length * 2) / engagementBase) * 100)
      );

      return {
        capsuleId: cap.id,
        sectorName: cap.locationName,
        code: cap.code,
        scans: stat.scans,
        clicks: stat.clicks || 0,
        uniqueVisitors: stat.uniqueVisitors,
        memoriesCount: cap.memories.length,
        spotsCount: spotsForSector.length,
        spotVisits: stat.spotViews,
        shares: stat.shares,
        topOriginCity: topUnit?.homeCity || 'Santiago (RM)',
        engagementRate,
      };
    })
    .sort((a, b) => b.scans - a.scans);

  const filteredUnits = dbAnalytics.magnetUnits.filter(
    (u) => !filterCapsuleId || u.capsuleId === filterCapsuleId
  );

  // Aggregate visitor origin cities
  const originMap: Record<
    string,
    {
      city: string;
      region: string;
      country: string;
      gps: { lat: number; lng: number };
      magnetsCount: number;
      scansCount: number;
      sectorCounts: Record<string, number>;
    }
  > = {};

  for (const unit of filteredUnits) {
    const key = unit.homeCity;
    if (!originMap[key]) {
      originMap[key] = {
        city: unit.homeCity,
        region: unit.homeRegion,
        country: unit.homeCountry,
        gps: unit.homeGps,
        magnetsCount: 0,
        scansCount: 0,
        sectorCounts: {},
      };
    }
    originMap[key].magnetsCount += 1;
    originMap[key].scansCount += unit.scans;
    const sectorName = dbCapsules[unit.capsuleId]?.locationName || unit.capsuleId;
    originMap[key].sectorCounts[sectorName] =
      (originMap[key].sectorCounts[sectorName] || 0) + unit.scans;
  }

  const totalOriginScans = Math.max(
    Object.values(originMap).reduce((sum, o) => sum + o.scansCount, 0),
    1
  );

  const origins = Object.values(originMap)
    .map((o) => {
      const topSectorEntry = Object.entries(o.sectorCounts).sort((a, b) => b[1] - a[1])[0];
      return {
        city: o.city,
        region: o.region,
        country: o.country,
        gps: o.gps,
        magnetsCount: o.magnetsCount,
        scansCount: o.scansCount,
        sharePercent: Math.round((o.scansCount / totalOriginScans) * 100),
        topSector: topSectorEntry?.[0] || 'Pichilemu',
      };
    })
    .sort((a, b) => b.scansCount - a.scansCount);

  // Popular hidden spots ranking
  const popularSpots = Object.values(dbHiddenSpots)
    .filter((sp) => !filterCapsuleId || sp.capsuleId === filterCapsuleId)
    .map((sp) => {
      const stat = dbAnalytics.spotStats[sp.id] || { views: 0, memoriesCreated: 0 };
      const views = Math.max(stat.views, stat.memoriesCreated);
      const conversionRate = views > 0 ? Math.round((stat.memoriesCreated / views) * 100) : 0;
      return {
        spotId: sp.id,
        capsuleId: sp.capsuleId,
        sectorName: dbCapsules[sp.capsuleId]?.locationName || sp.capsuleId,
        spotName: sp.name,
        category: sp.category,
        views,
        memoriesCreated: stat.memoriesCreated,
        conversionRate,
        gps: sp.gps,
      };
    })
    .sort((a, b) => b.views - a.views);

  const magnets = filteredUnits
    .map((u) => {
      const cap = dbCapsules[u.capsuleId];
      return {
        capsuleId: u.capsuleId,
        code: u.code,
        albumTitle: cap?.title || u.capsuleId,
        destinationSector: cap?.locationName || u.capsuleId,
        destinationGps: {
          lat: cap?.infographic?.latitude || -34.39,
          lng: cap?.infographic?.longitude || -72.01,
        },
        homeCity: u.homeCity,
        homeRegion: u.homeRegion,
        homeCountry: u.homeCountry,
        homeGps: u.homeGps,
        source: u.source,
        scans: u.scans,
        shares: u.shares,
        memoriesCount: cap?.memories?.length || 0,
        lastActiveAt: u.lastActiveAt,
      };
    })
    .sort((a, b) => Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));

  const totalScans = sectorRows.reduce((s, r) => s + r.scans, 0);
  const totalClicks = sectorRows.reduce((s, r) => s + (r.clicks || 0), 0);
  const uniqueVisitors = sectorRows.reduce((s, r) => s + r.uniqueVisitors, 0);
  const totalMemories = sectorRows.reduce((s, r) => s + r.memoriesCount, 0);
  const totalShares = sectorRows.reduce((s, r) => s + r.shares, 0);
  const totalSpotViews = sectorRows.reduce((s, r) => s + r.spotVisits, 0);

  // Actionable Tourism Insights derived from real numbers
  const topSector = sectorRows[0];
  const topOrigin = origins[0];
  const topSpot = popularSpots[0];
  const underServedSector = [...sectorRows]
    .filter((s) => s.capsuleId !== '4medio-108')
    .sort((a, b) => a.spotsCount - b.spotsCount || a.scans - b.scans)[0];

  const insights = [
    topSector
      ? {
          title: 'Sector líder en atracción turística',
          sector: topSector.sectorName,
          metricLabel: `${topSector.scans} visualizaciones · ${topSector.clicks} clics`,
          recommendation: `${topSector.sectorName} concentra la mayor recurrencia desde refrigeradores en ${topSector.topOriginCity}. Ideal para alianzas con cafés y escuelas de surf locales.`,
        }
      : null,
    topOrigin
      ? {
          title: 'Principal mercado emisor de visitantes',
          sector: topOrigin.city,
          metricLabel: `${topOrigin.sharePercent}% de las aperturas`,
          recommendation: `La mayor densidad de imanes activos vive en ${topOrigin.city} con foco en ${topOrigin.topSector}; enfoca pauta de escapadas de fin de semana hacia esa zona.`,
        }
      : null,
    topSpot
      ? {
          title: 'Rincón oculto con mayor tracción',
          sector: topSpot.spotName,
          metricLabel: `${topSpot.views} vistas · ${topSpot.conversionRate}% crea recuerdo`,
          recommendation: `${topSpot.spotName} (${topSpot.sectorName}) lidera la conversión de guía a recuerdo. Puedes replicar su formato en sectores con menor visibilidad.`,
        }
      : null,
    underServedSector
      ? {
          title: 'Oportunidad de desarrollo local',
          sector: underServedSector.sectorName,
          metricLabel: `${underServedSector.spotsCount} rincón configurado`,
          recommendation: `Agregar 2 nuevos rincones ocultos y tips fotográficos en ${underServedSector.sectorName} ayudará a descentralizar el flujo desde la costa principal.`,
        }
      : null,
  ].filter(Boolean);

  const filteredVisitors = dbVisitors
    .filter((v) => !filterCapsuleId || v.capsuleId === filterCapsuleId)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const guideOnlyVisitorsCount = filteredVisitors.filter(
    (v) => v.visitorType !== 'comprador_album'
  ).length;
  const albumBuyersCount = filteredVisitors.filter(
    (v) => v.visitorType === 'comprador_album'
  ).length;
  const totalGuideCheckins = filteredVisitors.reduce(
    (sum, v) => sum + (v.visitedSpotIds?.length || 0),
    0
  );

  return {
    generatedAt: new Date().toISOString(),
    totals: {
      totalScans,
      totalClicks,
      uniqueVisitors,
      trackedMagnets: magnets.length,
      totalMemories,
      totalShares,
      totalSpotViews,
      topOriginCity: topOrigin?.city || 'Santiago (RM)',
      topSector: topSector?.sectorName || 'Pichilemu',
      registeredVisitorsCount: filteredVisitors.length,
      guideOnlyVisitorsCount,
      albumBuyersCount,
      totalGuideCheckins,
    },
    sectors: sectorRows,
    origins,
    popularSpots,
    magnets,
    registeredVisitors: filteredVisitors,
    dailyTrend: dbAnalytics.dailyTrend,
    insights,
  };
}

app.get('/api/analytics/summary', (req, res) => {
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : undefined;
  res.json(buildAnalyticsSummary(capsuleId || undefined));
});

app.post('/api/analytics/event', (req, res) => {
  const { type, capsuleId, spotId, memoryId, visitorId, clientCity, clientGps } = req.body || {};
  if (!type || !capsuleId) {
    return res.status(400).json({ error: 'type and capsuleId are required' });
  }

  if (!dbAnalytics.sectorStats[capsuleId]) {
    dbAnalytics.sectorStats[capsuleId] = {
      scans: 0,
      clicks: 0,
      uniqueVisitors: 0,
      spotViews: 0,
      shares: 0,
    };
  }
  const sec = dbAnalytics.sectorStats[capsuleId];
  if (typeof sec.clicks !== 'number') sec.clicks = 0;
  const bucket = ensureDailyTodayBucket() as any;
  if (typeof bucket.clicks !== 'number') bucket.clicks = 0;

  const nowIso = new Date().toISOString();
  let primaryUnit = dbAnalytics.magnetUnits.find((u) => u.capsuleId === capsuleId);

  // Silently register or update physical magnet location if hints are passed
  if (clientCity || clientGps) {
    const resolvedCity = clientCity ? String(clientCity).trim() : '';
    const preset = resolveCityEntry(resolvedCity);
    const finalGps = clientGps && typeof clientGps.lat === 'number'
      ? clientGps
      : preset?.gps || { lat: -33.4489, lng: -70.6693 };
    const finalCity = preset?.city || resolvedCity || 'Santiago (RM)';
    const finalRegion = preset?.region || 'Chile';
    const finalCountry = preset?.country || 'Chile';

    if (primaryUnit) {
      primaryUnit.homeCity = finalCity;
      primaryUnit.homeRegion = finalRegion;
      primaryUnit.homeCountry = finalCountry;
      primaryUnit.homeGps = finalGps;
      primaryUnit.lastActiveAt = nowIso;
    }
  }

  if (primaryUnit) {
    primaryUnit.lastActiveAt = nowIso;
  }

  if (type === 'nfc_scan' || type === 'album_view') {
    sec.scans += 1;
    bucket.scans += 1;
    if (primaryUnit) primaryUnit.scans += 1;
    if (visitorId) {
      if (!dbAnalytics.seenVisitors[capsuleId]) dbAnalytics.seenVisitors[capsuleId] = [];
      if (!dbAnalytics.seenVisitors[capsuleId].includes(visitorId)) {
        dbAnalytics.seenVisitors[capsuleId].push(visitorId);
        sec.uniqueVisitors += 1;
      }
    }
  } else if (type === 'owner_config') {
    // Direct shortcut access to the memory page configurator.
    // Does NOT count as a physical NFC scan!
    if (primaryUnit) {
      primaryUnit.lastActiveAt = nowIso;
    }
  } else if (type === 'memory_click') {
    sec.clicks = (sec.clicks || 0) + 1;
    bucket.clicks = (bucket.clicks || 0) + 1;
    if (primaryUnit) {
      primaryUnit.clicks = (primaryUnit.clicks || 0) + 1;
      primaryUnit.scans += 1;
    }
  } else if (type === 'spot_view') {
    sec.spotViews += 1;
    sec.clicks = (sec.clicks || 0) + 1;
    bucket.clicks = (bucket.clicks || 0) + 1;
    if (primaryUnit) primaryUnit.scans += 1;
    if (spotId) {
      if (!dbAnalytics.spotStats[spotId]) {
        dbAnalytics.spotStats[spotId] = { views: 0, memoriesCreated: 0 };
      }
      dbAnalytics.spotStats[spotId].views += 1;
    }
  } else if (type === 'memory_upload') {
    bucket.uploads += 1;
    if (spotId) {
      if (!dbAnalytics.spotStats[spotId]) {
        dbAnalytics.spotStats[spotId] = { views: 0, memoriesCreated: 0 };
      }
      dbAnalytics.spotStats[spotId].memoriesCreated += 1;
    }
  } else if (type === 'story_share') {
    sec.shares += 1;
    bucket.shares += 1;
    if (primaryUnit) primaryUnit.shares += 1;
  }

  persistAnalyticsState();
  res.json({ success: true });
});

app.post('/api/analytics/magnet-location', async (req, res) => {
  const { capsuleId, city, region, country, gps, source } = req.body || {};
  if (!capsuleId) {
    return res.status(400).json({ error: 'capsuleId is required' });
  }

  const cap = dbCapsules[capsuleId];
  let resolvedCity = typeof city === 'string' ? city.trim() : '';
  let resolvedRegion = typeof region === 'string' ? region.trim() : '';
  let resolvedCountry = typeof country === 'string' ? country.trim() : 'Chile';
  let resolvedGps =
    gps && typeof gps.lat === 'number' && typeof gps.lng === 'number'
      ? { lat: Number(gps.lat.toFixed(4)), lng: Number(gps.lng.toFixed(4)) }
      : null;

  const preset = resolveCityEntry(resolvedCity);
  if (preset && !resolvedGps) {
    resolvedCity = preset.city;
    resolvedRegion = resolvedRegion || preset.region;
    resolvedCountry = preset.country;
    resolvedGps = preset.gps;
  }

  if (resolvedGps && !resolvedCity) {
    const geo = await reverseGeocodeHomeLocation(resolvedGps.lat, resolvedGps.lng);
    if (geo) {
      resolvedCity = geo.city;
      resolvedRegion = geo.region;
      resolvedCountry = geo.country;
    } else {
      resolvedCity = `Ubicación (${resolvedGps.lat.toFixed(2)}, ${resolvedGps.lng.toFixed(2)})`;
      resolvedRegion = 'Registrada por GPS';
    }
  }

  if (!resolvedCity) {
    return res.status(400).json({ error: 'Debes indicar ciudad o coordenadas GPS.' });
  }
  if (!resolvedGps) {
    resolvedGps = { lat: -33.4489, lng: -70.6693 };
  }

  const existing = dbAnalytics.magnetUnits.find((u) => u.capsuleId === capsuleId);
  if (existing) {
    existing.homeCity = resolvedCity;
    existing.homeRegion = resolvedRegion || existing.homeRegion;
    existing.homeCountry = resolvedCountry || existing.homeCountry;
    existing.homeGps = resolvedGps;
    existing.source = source === 'gps' ? 'gps' : 'manual';
    existing.lastActiveAt = new Date().toISOString();
  } else {
    dbAnalytics.magnetUnits.push({
      magnetUnitId: `unit-${capsuleId}-${Date.now()}`,
      capsuleId,
      code: cap?.code || capsuleId.toUpperCase(),
      homeCity: resolvedCity,
      homeRegion: resolvedRegion || 'Chile',
      homeCountry: resolvedCountry || 'Chile',
      homeGps: resolvedGps,
      source: source === 'gps' ? 'gps' : 'manual',
      scans: 1,
      shares: 0,
      lastActiveAt: new Date().toISOString(),
    });
  }

  persistAnalyticsState();
  res.json({
    success: true,
    location: {
      city: resolvedCity,
      region: resolvedRegion || 'Chile',
      country: resolvedCountry,
      gps: resolvedGps,
    },
  });
});

app.get('/api/analytics/export.csv', (req, res) => {
  const capsuleId = typeof req.query.capsuleId === 'string' ? req.query.capsuleId : undefined;
  const summary = buildAnalyticsSummary(capsuleId || undefined);
  const esc = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

  const lines: string[] = [
    'Tipo,Sector/Ciudad,Codigo,Escaneos,VisitantesUnicos,Recuerdos,Rincones,VistasRincones,Compartidos,OrigenPrincipal',
    ...summary.sectors.map((s) =>
      [
        'Sector',
        esc(s.sectorName),
        esc(s.code),
        s.scans,
        s.uniqueVisitors,
        s.memoriesCount,
        s.spotsCount,
        s.spotVisits,
        s.shares,
        esc(s.topOriginCity),
      ].join(',')
    ),
    '',
    'OrigenVisitantes,Region,Pais,ImanesActivos,Escaneos,Porcentaje,SectorFavorito',
    ...summary.origins.map((o) =>
      [
        esc(o.city),
        esc(o.region),
        esc(o.country),
        o.magnetsCount,
        o.scansCount,
        `${o.sharePercent}%`,
        esc(o.topSector),
      ].join(',')
    ),
    '',
    'VisitanteRegistrado,TipoUsuario,CodigoAlbum,Correo,Telefono,CiudadOrigen,Sector,RinconesVisitados,UltimoRegistro',
    ...(summary.registeredVisitors || []).map((v) =>
      [
        esc(v.name),
        esc(v.visitorType === 'comprador_album' ? 'Comprador Album' : 'Visitante Guia'),
        esc(v.albumCode || ''),
        esc(v.email),
        esc(v.phone || ''),
        esc(v.originCity || ''),
        esc(v.capsuleId),
        v.visitedSpotIds?.length || 0,
        esc(v.updatedAt),
      ].join(',')
    ),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="anida-metricas-turismo.csv"');
  res.send('\uFEFF' + lines.join('\n'));
});

// Geographical & Encyclopedic Enrichment Route (OpenStreetMap Nominatim + Spanish Wikipedia)
app.post('/api/enrich-location', async (req, res) => {
  const { locationName, geographyContext } = req.body;
  if (!locationName) {
    return res.status(400).json({ error: 'El nombre de la localidad es obligatorio.' });
  }

  try {
    const result = await researchLocationWithOpenData(
      String(locationName).trim(),
      String(geographyContext || '').trim()
    );
    res.json(result);
  } catch (err: any) {
    console.error('OpenData Location Enrichment Error:', err);
    const notFound = String(err?.message || '').includes('LOCATION_NOT_FOUND');
    res.status(notFound ? 404 : 500).json({
      error: notFound
        ? 'No se encontró coincidencia exacta en OpenStreetMap ni Wikipedia. Verifica el nombre o créala manualmente.'
        : 'No se pudo consultar OpenStreetMap / Wikipedia en este momento. Puedes crear la localidad manualmente.',
      code: notFound ? 'LOCATION_NOT_FOUND' : 'ENRICH_FAILED',
    });
  }
});

// Auto-Enrich existing capsule infography using OpenStreetMap + Spanish Wikipedia
app.post('/api/enrich-capsule-ai/:id', async (req, res) => {
  const { id } = req.params;
  const cap = dbCapsules[id];
  if (!cap) {
    return res.status(404).json({ error: 'Capsule not found' });
  }

  try {
    const result = await researchLocationWithOpenData(
      cap.locationName,
      cap.infographic?.fullGeography || "Comuna de Pichilemu, Región de O'Higgins, Chile"
    );
    if (result.title) cap.title = result.title;
    if (result.subtitle) cap.subtitle = result.subtitle;
    cap.infographic = {
      fullGeography: result.fullGeography || cap.infographic?.fullGeography || '',
      summary: result.summary || cap.infographic?.summary || '',
      history: result.history || cap.infographic?.history || '',
      heritageAndTraditions:
        result.heritageAndTraditions || cap.infographic?.heritageAndTraditions || '',
      highlights:
        Array.isArray(result.highlights) && result.highlights.length > 0
          ? result.highlights
          : cap.infographic?.highlights || [],
      coordinatesLabel: result.coordinatesLabel || cap.infographic?.coordinatesLabel || '',
      latitude:
        typeof result.latitude === 'number'
          ? result.latitude
          : cap.infographic?.latitude || -34.39,
      longitude:
        typeof result.longitude === 'number'
          ? result.longitude
          : cap.infographic?.longitude || -72.01,
      sources:
        Array.isArray(result.sources) && result.sources.length > 0
          ? result.sources
          : cap.infographic?.sources || [],
    };
    if (result.recommendedCoverImage && !cap.coverImage.startsWith('/src/assets/')) {
      cap.coverImage = result.recommendedCoverImage;
    }

    res.json({ success: true, capsule: cap });
  } catch (err: any) {
    console.error('Error enriching capsule with OpenData:', err);
    res.status(500).json({
      error: 'Error al consultar OpenStreetMap y Wikipedia.',
    });
  }
});

import JSZip from 'jszip';

app.get(['/api/export-source-zip', '/anida-recuerdos-source.zip'], async (_req, res) => {
  const zipPath = path.join(process.cwd(), 'public', 'anida-recuerdos-source.zip');
  if (fs.existsSync(zipPath)) {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="anida-recuerdos-source.zip"');
    return res.sendFile(zipPath);
  }

  try {
    const zip = new JSZip();
    const excludeDirs = ['node_modules', '.git', 'dist', '.aistudio', '.cache'];
    const excludeFiles = [
      '.DS_Store',
      'server.js',
      '.env',
      '.env.local',
      '.env.production',
      'bun.lock',
      'anida-recuerdos-source.zip',
      'anida-source.tar.gz',
    ];

    const addRecursive = (dirPath: string, zipFolder: JSZip) => {
      const entries = fs.readdirSync(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (excludeDirs.includes(entry.name)) continue;
        if (excludeFiles.includes(entry.name)) continue;
        // Skip ephemeral conversation screenshots in public/assets/aistudio/image_*.png
        if (entry.name.startsWith('image_') && entry.name.endsWith('.png')) continue;
        if (entry.name.endsWith('.tar.gz') || entry.name.endsWith('.zip')) continue;

        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
          const subFolder = zipFolder.folder(entry.name);
          if (subFolder) {
            addRecursive(fullPath, subFolder);
          }
        } else if (entry.isFile()) {
          const content = fs.readFileSync(fullPath);
          zipFolder.file(entry.name, content);
        }
      }
    };

    addRecursive(process.cwd(), zip);

    const docsFolder = zip.folder('docs');
    if (docsFolder) {
      docsFolder.file('ANIDA_PITCH_CORFO_MUNICIPIOS.md', PITCH_TEXT_CORFO);
      docsFolder.file('ANIDA_MANUAL_DE_USO.md', USER_MANUAL);
      docsFolder.file('ANIDA_MANUAL_TECNICO_FRONT_BACK.md', TECHNICAL_MANUAL);
      docsFolder.file('ANIDA_GUIA_OPERACIONAL.md', OPERATIONS_MANUAL);
    }

    zip.file('README.md', README_EXPORT_MD);
    zip.file('CLOUDFLARE_DEPLOY.md', CLOUDFLARE_DEPLOY_EXPORT_MD);

    const zipContent = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    fs.writeFileSync(zipPath, zipContent);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', String(zipContent.length));
    res.setHeader('Content-Disposition', 'attachment; filename="anida-recuerdos-source.zip"');
    res.send(zipContent);
  } catch (err: any) {
    console.error('Error generating source zip:', err);
    res.status(500).json({ error: 'No se pudo generar el archivo ZIP del código fuente.' });
  }
});

async function startServer() {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
