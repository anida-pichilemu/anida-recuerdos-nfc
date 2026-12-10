import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Activity,
  BarChart3,
  Compass,
  Download,
  Globe2,
  MapPin,
  RefreshCw,
  Share2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AnalyticsSummary, MagnetCapsule } from '../types';
import {
  buildLocalAnalyticsSummary,
  fetchApiJson,
  loadLocalSpots,
} from '../utils/apiFallback';

interface AnalyticsDashboardProps {
  capsules: MagnetCapsule[];
  refreshSignal?: number;
}

type OriginMapLens = 'origins' | 'sector-heat';

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - Date.parse(iso);
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Reciente';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'Hace un momento';
  if (mins < 60) return `Hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Hace ${hrs} h`;
  const days = Math.floor(hrs / 24);
  return `Hace ${days} d`;
}

export default function AnalyticsDashboard({
  capsules,
  refreshSignal = 0,
}: AnalyticsDashboardProps) {
  const [selectedCapsuleId, setSelectedCapsuleId] = useState<string>('');
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [mapLens, setMapLens] = useState<OriginMapLens>('origins');
  const [visitorSegmentFilter, setVisitorSegmentFilter] = useState<
    'all' | 'guia_visitante' | 'comprador_album'
  >('all');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const loadSummary = async (capsuleFilter = selectedCapsuleId) => {
    setLoading(true);
    setError('');
    try {
      const url = capsuleFilter
        ? `/api/analytics/summary?capsuleId=${encodeURIComponent(capsuleFilter)}`
        : '/api/analytics/summary';
      const data = await fetchApiJson<AnalyticsSummary>(url);
      if (data) {
        setSummary(data);
      } else {
        setSummary(
          buildLocalAnalyticsSummary(
            capsules,
            loadLocalSpots(),
            capsuleFilter || undefined
          )
        );
      }
    } catch {
      setSummary(
        buildLocalAnalyticsSummary(
          capsules,
          loadLocalSpots(),
          capsuleFilter || undefined
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary(selectedCapsuleId);
  }, [selectedCapsuleId, refreshSignal]);

  // Initialize Leaflet tracking map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [-33.9, -71.2],
      zoom: 6,
      zoomControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri &mdash; World Street Map',
        maxZoom: 18,
      }
    ).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Re-render map layers whenever summary or mapLens changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || !summary) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    if (mapLens === 'origins') {
      // Destination anchor(s)
      summary.magnets.forEach((m) => {
        L.polyline(
          [
            [m.homeGps.lat, m.homeGps.lng],
            [m.destinationGps.lat, m.destinationGps.lng],
          ],
          {
            color: '#d97706',
            weight: 1.75,
            opacity: 0.45,
            dashArray: '5, 6',
          }
        ).addTo(group);

        // Destination dot
        const destIcon = L.divIcon({
          className: '',
          html: `<div style="width:14px;height:14px;border-radius:9999px;background:#0f766e;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });
        L.marker([m.destinationGps.lat, m.destinationGps.lng], { icon: destIcon })
          .bindPopup(
            `<div style="font-family:system-ui,sans-serif;font-size:12px;">
              <strong>Destino: ${m.destinationSector}</strong><br/>
              <span style="color:#57534e;">Sector turístico de los recuerdos</span>
            </div>`
          )
          .addTo(group);
        boundsPoints.push([m.destinationGps.lat, m.destinationGps.lng]);
      });

      // Origin city clusters
      summary.origins.forEach((origin) => {
        const radius = Math.max(12, Math.min(24, 10 + origin.magnetsCount * 3));
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:${radius * 2}px;height:${radius * 2}px;border-radius:9999px;background:rgba(217,119,6,0.92);color:#fff;border:2.5px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">${origin.magnetsCount}</div>`,
          iconSize: [radius * 2, radius * 2],
          iconAnchor: [radius, radius],
        });
        L.marker([origin.gps.lat, origin.gps.lng], { icon })
          .bindPopup(
            `<div style="font-family:system-ui,sans-serif;font-size:12px;min-width:170px;">
              <strong>${origin.city}</strong><br/>
              <span style="color:#57534e;">${origin.region}, ${origin.country}</span><br/>
              <div style="margin-top:4px;font-weight:600;color:#b45309;">${origin.magnetsCount} imán(es) · ${origin.scansCount} escaneos (${origin.sharePercent}%)</div>
              <div style="font-size:11px;color:#44403c;">Sector favorito: ${origin.topSector}</div>
            </div>`
          )
          .addTo(group);
        boundsPoints.push([origin.gps.lat, origin.gps.lng]);
      });
    } else {
      // Sector & hidden spot tourist activity heat map
      summary.popularSpots.forEach((spot) => {
        const radius = Math.max(12, Math.min(26, 8 + Math.round(spot.views / 4)));
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:${radius * 2}px;height:${radius * 2}px;border-radius:9999px;background:rgba(13,148,136,0.88);color:#fff;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:11px;">${spot.views}</div>`,
          iconSize: [radius * 2, radius * 2],
          iconAnchor: [radius, radius],
        });
        L.marker([spot.gps.lat, spot.gps.lng], { icon })
          .bindPopup(
            `<div style="font-family:system-ui,sans-serif;font-size:12px;min-width:170px;">
              <strong>${spot.spotName}</strong><br/>
              <span style="color:#0f766e;">${spot.sectorName} · ${spot.category}</span><br/>
              <div style="margin-top:4px;">${spot.views} vistas · ${spot.memoriesCreated} recuerdos (${spot.conversionRate}%)</div>
            </div>`
          )
          .addTo(group);
        boundsPoints.push([spot.gps.lat, spot.gps.lng]);
      });

      summary.magnets.forEach((m) => {
        boundsPoints.push([m.destinationGps.lat, m.destinationGps.lng]);
      });
    }

    if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: mapLens === 'origins' ? 8 : 13 });
    }
    setTimeout(() => map.invalidateSize(), 100);
  }, [summary, mapLens]);

  const maxTrendScans = summary
    ? Math.max(...summary.dailyTrend.map((d) => d.scans), 1)
    : 1;

  const handleExportCsv = async () => {
    const exportUrl = selectedCapsuleId
      ? `/api/analytics/export.csv?capsuleId=${encodeURIComponent(selectedCapsuleId)}`
      : '/api/analytics/export.csv';
    try {
      const res = await fetch(exportUrl);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('csv')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'anida-metricas-turismo.csv';
        a.click();
        URL.revokeObjectURL(url);
        return;
      }
    } catch {
      // fall through to client-side CSV generation
    }
    if (!summary) return;
    const esc = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const lines = [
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
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anida-metricas-turismo.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 text-xs text-stone-100">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-amber-400" />
            <span>Seguimiento Turístico y Rastreo de Imanes</span>
          </h2>
          <p className="text-[11px] text-neutral-400 mt-0.5">
            Popularidad por sector, conversión de rincones ocultos y origen geográfico de cada imán físico.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedCapsuleId}
            onChange={(e) => setSelectedCapsuleId(e.target.value)}
            className="bg-neutral-900 border border-neutral-700 rounded-lg px-2.5 py-2 text-xs text-white min-h-[38px]"
          >
            <option value="">Todos los sectores ({capsules.length})</option>
            {capsules.map((c) => (
              <option key={c.id} value={c.id}>
                {c.locationName} ({c.code})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => loadSummary(selectedCapsuleId)}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-medium inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold inline-flex items-center gap-1.5 min-h-[38px] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-xs">
          {error}
        </div>
      )}

      {loading && !summary ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-neutral-950/70 border border-neutral-800" />
          ))}
        </div>
      ) : summary ? (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between text-neutral-400 text-[11px]">
                <span>Aperturas e Interacciones</span>
                <Activity className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-xl font-bold text-white font-mono tabular-nums">
                {summary.totals.totalScans.toLocaleString('es-CL')}
              </p>
              <p className="text-[11px] text-neutral-400 font-mono tabular-nums">
                {summary.totals.totalClicks?.toLocaleString('es-CL') || 0} clics · {summary.totals.uniqueVisitors} visitantes únicos
              </p>
            </div>

            <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between text-neutral-400 text-[11px]">
                <span>Imanes rastreados</span>
                <Globe2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="text-xl font-bold text-white font-mono tabular-nums">
                {summary.totals.trackedMagnets}
              </p>
              <p className="text-[11px] text-neutral-400 truncate">
                Origen principal: {summary.totals.topOriginCity}
              </p>
            </div>

            <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between text-neutral-400 text-[11px]">
                <span>Vistas en rincones ocultos</span>
                <Compass className="w-3.5 h-3.5 text-teal-400" />
              </div>
              <p className="text-xl font-bold text-white font-mono tabular-nums">
                {summary.totals.totalSpotViews.toLocaleString('es-CL')}
              </p>
              <p className="text-[11px] text-neutral-400 font-mono tabular-nums">
                {summary.totals.totalMemories} recuerdos guardados en álbumes
              </p>
            </div>

            <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-1">
              <div className="flex items-center justify-between text-neutral-400 text-[11px]">
                <span>Compartidos y Registros</span>
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="text-xl font-bold text-white font-mono tabular-nums">
                {summary.totals.totalShares.toLocaleString('es-CL')}
              </p>
              <p className="text-[11px] text-emerald-400 font-mono tabular-nums truncate">
                {summary.totals.guideOnlyVisitorsCount ??
                  (summary.registeredVisitors || []).filter(
                    (v) => v.visitorType !== 'comprador_album'
                  ).length}{' '}
                Guía ·{' '}
                <span className="text-amber-400">
                  {summary.totals.albumBuyersCount ??
                    (summary.registeredVisitors || []).filter(
                      (v) => v.visitorType === 'comprador_album'
                    ).length}{' '}
                  Álbum
                </span>
              </p>
            </div>
          </div>

          {/* Interactive Tracking Map + Origin Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-400" />
                    <span>Mapa de Rastreo: Origen de Imanes y Destino</span>
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    {mapLens === 'origins'
                      ? 'Círculos ámbar: ciudad donde reside cada imán · Verde: destino en costa.'
                      : 'Círculos teal: densidad de consultas en rincones turísticos del sector.'}
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-neutral-900 border border-neutral-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setMapLens('origins')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                      mapLens === 'origins'
                        ? 'bg-amber-600 text-white'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    Origen de imanes
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapLens('sector-heat')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                      mapLens === 'sector-heat'
                        ? 'bg-teal-600 text-white'
                        : 'text-neutral-300 hover:text-white'
                    }`}
                  >
                    Rincones del sector
                  </button>
                </div>
              </div>

              <div
                ref={mapContainerRef}
                className="w-full h-[270px] rounded-lg overflow-hidden border border-neutral-800 bg-neutral-900"
              />
            </div>

            {/* Visitor Origin Breakdown */}
            <div className="lg:col-span-5 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 flex flex-col justify-between space-y-3">
              <div>
                <h3 className="text-xs font-bold text-white">
                  De dónde nos visitan ({summary.origins.length} ciudades)
                </h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Distribución por residencia actual de los imanes físicos rastreados.
                </p>
              </div>

              <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                {summary.origins.length === 0 ? (
                  <p className="text-[11px] text-neutral-500">
                    Aún no hay ubicaciones registradas para este filtro.
                  </p>
                ) : (
                  summary.origins.map((orig) => (
                    <div key={orig.city} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-semibold text-stone-100 truncate block">
                            {orig.city}
                          </span>
                          <span className="text-[11px] text-neutral-400">
                            {orig.region} · favorito {orig.topSector}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] text-amber-400 shrink-0">
                          {orig.sharePercent}% · {orig.magnetsCount} imán
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.max(orig.sharePercent, 6)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* 14-day Trend + Sector Popularity Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-amber-400" />
                    <span>Actividad últimos 14 días</span>
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Escaneos NFC diarios y creación de recuerdos
                  </p>
                </div>
              </div>

              <div className="h-32 flex items-end gap-1.5 pt-2">
                {summary.dailyTrend.map((day) => {
                  const barPct = Math.max(8, Math.round((day.scans / maxTrendScans) * 100));
                  return (
                    <div
                      key={day.date}
                      className="flex-1 flex flex-col items-center gap-1 group"
                      title={`${day.label}: ${day.scans} escaneos · ${day.uploads} recuerdos · ${day.shares} compartidos`}
                    >
                      <div className="w-full h-24 flex items-end justify-center">
                        <div
                          className="w-full max-w-[18px] rounded-t bg-amber-500/85 group-hover:bg-amber-400 transition-colors"
                          style={{ height: `${barPct}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-neutral-500 font-mono tabular-nums truncate w-full text-center">
                        {day.label.split(' ')[0]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-2.5 overflow-x-auto">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-white">
                  Rendimiento por Sector Turístico
                </h3>
                <span className="text-[11px] text-neutral-400">
                  Ordenado por volumen de escaneos
                </span>
              </div>

              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-neutral-800 text-[11px] text-neutral-400">
                    <th className="py-2 font-medium">Sector</th>
                    <th className="py-2 font-medium text-right">Aperturas</th>
                    <th className="py-2 font-medium text-right">Clics</th>
                    <th className="py-2 font-medium text-right">Recuerdos</th>
                    <th className="py-2 font-medium text-right">Rincones</th>
                    <th className="py-2 font-medium text-right">Compartidos</th>
                    <th className="py-2 font-medium text-right">Principal origen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70 text-[11px]">
                  {summary.sectors.map((sec) => (
                    <tr key={sec.capsuleId} className="hover:bg-neutral-900/60">
                      <td className="py-2 font-semibold text-white">
                        {sec.sectorName}{' '}
                        <span className="text-neutral-500 font-mono">· {sec.code}</span>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-amber-400">
                        {sec.scans}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-emerald-400">
                        {sec.clicks || 0}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-neutral-200">
                        {sec.memoriesCount}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-teal-400">
                        {sec.spotVisits} ({sec.spotsCount})
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-neutral-200">
                        {sec.shares}
                      </td>
                      <td className="py-2 text-right text-neutral-300 truncate max-w-[130px]">
                        {sec.topOriginCity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tourism Insights & Popular Hidden Spots + Magnet Fleet Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Insights */}
            <div className="lg:col-span-6 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-2.5">
              <h3 className="text-xs font-bold text-white">
                Oportunidades para Potenciar cada Sector
              </h3>
              <div className="divide-y divide-neutral-800/80">
                {summary.insights.map((ins, idx) => (
                  <div key={idx} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-bold text-stone-100">
                        {ins.title} · <span className="text-amber-400">{ins.sector}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] text-teal-400">
                        {ins.metricLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      {ins.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Hidden Spots + Active Magnets */}
            <div className="lg:col-span-6 bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-3 overflow-x-auto">
              <div>
                <h3 className="text-xs font-bold text-white">
                  Registro de Magnéticos Rastreados ({summary.magnets.length})
                </h3>
                <p className="text-[11px] text-neutral-400">
                  Seguimiento en vivo de dónde se ubica cada imán físico y su actividad.
                </p>
              </div>

              <table className="w-full text-left border-collapse min-w-[440px]">
                <thead>
                  <tr className="border-b border-neutral-800 text-[11px] text-neutral-400">
                    <th className="py-1.5 font-medium">Código</th>
                    <th className="py-1.5 font-medium">Sector álbum</th>
                    <th className="py-1.5 font-medium">Ubicación del imán</th>
                    <th className="py-1.5 font-medium text-right">Aperturas</th>
                    <th className="py-1.5 font-medium text-right">Clics</th>
                    <th className="py-1.5 font-medium text-right">Actividad</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/70 text-[11px]">
                  {summary.magnets.map((mag, idx) => (
                    <tr key={`${mag.code}-${idx}`} className="hover:bg-neutral-900/60">
                      <td className="py-2 font-mono font-semibold text-amber-400">
                        {mag.code}
                      </td>
                      <td className="py-2 text-neutral-200">{mag.destinationSector}</td>
                      <td className="py-2 text-stone-100">
                        {mag.homeCity}{' '}
                        <span className="text-neutral-500">
                          · {mag.source === 'gps' ? 'GPS' : mag.source === 'manual' ? 'Declarado' : 'Est.'}
                        </span>
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-amber-400">
                        {mag.scans}
                      </td>
                      <td className="py-2 text-right font-mono tabular-nums text-emerald-400">
                        {mag.clicks || 0}
                      </td>
                      <td className="py-2 text-right text-neutral-400 whitespace-nowrap">
                        {formatRelativeTime(mag.lastActiveAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Registered Guide / Passport Visitors Metrics Table */}
          {(() => {
            const allReg = summary.registeredVisitors || [];
            const guideCount = allReg.filter(
              (v) => v.visitorType !== 'comprador_album'
            ).length;
            const buyerCount = allReg.filter(
              (v) => v.visitorType === 'comprador_album'
            ).length;
            const visibleVisitors =
              visitorSegmentFilter === 'all'
                ? allReg
                : visitorSegmentFilter === 'comprador_album'
                ? allReg.filter((v) => v.visitorType === 'comprador_album')
                : allReg.filter((v) => v.visitorType !== 'comprador_album');

            return (
              <div className="bg-neutral-950/70 border border-neutral-800 rounded-xl p-3.5 space-y-3 overflow-x-auto">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        Registros de Visitantes vs. Compradores de Álbum ({allReg.length})
                      </span>
                    </h3>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      Diferencia entre turistas que usan solo la guía de rincones y quienes compraron un imán/álbum ANIDA para sus fotos.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisitorSegmentFilter('all')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        visitorSegmentFilter === 'all'
                          ? 'bg-stone-100 text-stone-950'
                          : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                      }`}
                    >
                      Todos ({allReg.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorSegmentFilter('guia_visitante')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        visitorSegmentFilter === 'guia_visitante'
                          ? 'bg-teal-600 text-white'
                          : 'bg-neutral-900 text-teal-300 hover:bg-neutral-800'
                      }`}
                    >
                      Solo Guía ({guideCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisitorSegmentFilter('comprador_album')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        visitorSegmentFilter === 'comprador_album'
                          ? 'bg-amber-600 text-white'
                          : 'bg-neutral-900 text-amber-300 hover:bg-neutral-800'
                      }`}
                    >
                      Compraron Álbum ({buyerCount})
                    </button>
                  </div>
                </div>

                {visibleVisitors.length === 0 ? (
                  <p className="text-[11px] text-neutral-400 py-2">
                    {allReg.length === 0
                      ? 'Aún no hay visitantes registrados. Cuando un turista o comprador ingrese sus datos para guardar su ruta, aparecerá aquí segmentado.'
                      : 'No hay registros en esta categoría por ahora.'}
                  </p>
                ) : (
                  <table className="w-full text-left border-collapse min-w-[600px]">
                    <thead>
                      <tr className="border-b border-neutral-800 text-[11px] text-neutral-400">
                        <th className="py-1.5 font-medium">Visitante</th>
                        <th className="py-1.5 font-medium">Tipo de usuario</th>
                        <th className="py-1.5 font-medium">Contacto</th>
                        <th className="py-1.5 font-medium">Ciudad de origen</th>
                        <th className="py-1.5 font-medium">Sector guía</th>
                        <th className="py-1.5 font-medium text-right">Avance ruta</th>
                        <th className="py-1.5 font-medium text-right">Última actividad</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/70 text-[11px]">
                      {visibleVisitors.map((vis) => {
                        const sec = summary.sectors.find((s) => s.capsuleId === vis.capsuleId);
                        const totalInSec = sec?.spotsCount || 0;
                        const visitedCount = vis.visitedSpotIds?.length || 0;
                        const isBuyer = vis.visitorType === 'comprador_album';
                        return (
                          <tr key={vis.visitorId} className="hover:bg-neutral-900/60">
                            <td className="py-2 font-semibold text-white">{vis.name}</td>
                            <td className="py-2">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  isBuyer
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                    : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                                }`}
                              >
                                {isBuyer
                                  ? `Comprador Álbum${vis.albumCode ? ` · ${vis.albumCode}` : ''}`
                                  : 'Solo Guía (Sin álbum)'}
                              </span>
                            </td>
                            <td className="py-2 text-neutral-300">
                              {[vis.email, vis.phone].filter(Boolean).join(' · ') || '—'}
                            </td>
                            <td className="py-2 text-amber-300">
                              {vis.originCity || 'No especificada'}
                            </td>
                            <td className="py-2 text-neutral-300">
                              {sec?.sectorName || vis.capsuleId}
                            </td>
                            <td className="py-2 text-right font-mono tabular-nums text-emerald-400">
                              {visitedCount}
                              {totalInSec > 0 ? `/${totalInSec}` : ''} visitados
                            </td>
                            <td className="py-2 text-right text-neutral-400 whitespace-nowrap">
                              {formatRelativeTime(vis.updatedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })()}
        </>
      ) : null}
    </div>
  );
}
