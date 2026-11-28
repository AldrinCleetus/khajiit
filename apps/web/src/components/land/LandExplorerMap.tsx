import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Layers, LocateFixed, RefreshCw } from 'lucide-react';
import { formatIndianPrice } from '@/hooks/usePreferences';
import type { PropertyListing } from '@/types/property';

interface LandExplorerMapProps {
  listings: PropertyListing[];
  activeListingId: string | null;
  onSelectListing: (id: string | null) => void;
  onHoverListing: (id: string | null) => void;
  onViewportChange: (bbox: string, zoom: number) => void;
  autoSearch: boolean;
  onToggleAutoSearch: (next: boolean) => void;
  hasPendingPan: boolean;
  onSearchThisArea: () => void;
  resultCount: number;
  isUpdating: boolean;
  flyToTarget?: { center: [number, number]; zoom: number; nonce: number } | null;
}

function formatPillPrice(amount: number): string {
  if (amount >= 10000000) {
    const cr = (amount / 10000000).toFixed(2).replace(/\.00$/, '').replace(/(\.[1-9])0$/, '$1');
    return `₹${cr}Cr`;
  }
  if (amount >= 100000) {
    const lakh = (amount / 100000).toFixed(1).replace(/\.0$/, '');
    return `₹${lakh}L`;
  }
  return formatIndianPrice(amount, true);
}

/**
 * Anchors the price pill ~12px above the northernmost boundary edge of the plot
 * so it never overlaps the boundary outline or obscures the plot interior.
 */
function getEdgeAnchorLatLng(
  item: PropertyListing,
  showPolygon: boolean
): { latLng: [number, number]; anchor: [number, number] } {
  const pts = item.propertyMeta?.boundaryPolygon;
  if (showPolygon && pts && pts.length >= 3) {
    const maxLat = Math.max(...pts.map((p) => p[0]));
    const topEdgePts = pts.filter((p) => Math.abs(p[0] - maxLat) < 0.00015);
    const edgeLng =
      topEdgePts.reduce((sum, p) => sum + p[1], 0) / Math.max(1, topEdgePts.length);
    return {
      latLng: [maxLat, edgeLng],
      anchor: [38, 42], // 28px pill height + ~14px clearance above top stroke
    };
  }
  return {
    latLng: [item.latitude, item.longitude],
    anchor: [38, 14],
  };
}

interface ClusterBucket {
  key: string;
  lat: number;
  lng: number;
  items: PropertyListing[];
  minPrice: number;
}

function clusterListings(listings: PropertyListing[], zoom: number): ClusterBucket[] {
  const cellSizeDeg = zoom <= 7 ? 1.5 : zoom <= 9 ? 0.35 : 0.12;
  const buckets = new Map<string, ClusterBucket>();

  for (const item of listings) {
    const gx = Math.floor(item.latitude / cellSizeDeg);
    const gy = Math.floor(item.longitude / cellSizeDeg);
    const key = `${gx}:${gy}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(item);
      existing.minPrice = Math.min(existing.minPrice, item.price);
      existing.lat =
        existing.items.reduce((sum, i) => sum + i.latitude, 0) / existing.items.length;
      existing.lng =
        existing.items.reduce((sum, i) => sum + i.longitude, 0) / existing.items.length;
    } else {
      buckets.set(key, {
        key,
        lat: item.latitude,
        lng: item.longitude,
        items: [item],
        minPrice: item.price,
      });
    }
  }

  return Array.from(buckets.values());
}

export function LandExplorerMap({
  listings,
  activeListingId,
  onSelectListing,
  onHoverListing,
  onViewportChange,
  autoSearch,
  onToggleAutoSearch,
  hasPendingPan,
  onSearchThisArea,
  resultCount,
  isUpdating,
  flyToTarget,
}: LandExplorerMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const polygonsLayerRef = useRef<L.LayerGroup | null>(null);
  const debounceRef = useRef<number | null>(null);

  const [satelliteView, setSatelliteView] = useState(true);
  const [currentZoom, setCurrentZoom] = useState(11);

  const viewportCbRef = useRef(onViewportChange);
  viewportCbRef.current = onViewportChange;
  const selectCbRef = useRef(onSelectListing);
  selectCbRef.current = onSelectListing;
  const hoverCbRef = useRef(onHoverListing);
  hoverCbRef.current = onHoverListing;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [13.02, 77.64],
      zoom: 11,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const satTiles = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      }
    );
    satTiles.addTo(map);
    tileLayerRef.current = satTiles;

    polygonsLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);

    const emitBounds = () => {
      const b = map.getBounds();
      const bbox = [
        b.getWest().toFixed(5),
        b.getSouth().toFixed(5),
        b.getEast().toFixed(5),
        b.getNorth().toFixed(5),
      ].join(',');
      const z = map.getZoom();
      setCurrentZoom(z);
      viewportCbRef.current(bbox, z);
    };

    map.on('moveend', () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(emitBounds, 250);
    });

    map.on('click', () => {
      selectCbRef.current(null);
    });

    mapRef.current = map;
    window.setTimeout(emitBounds, 50);

    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const nextTiles = satelliteView
      ? L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          { attribution: 'Esri, Maxar, Earthstar Geographics', maxZoom: 19 }
        )
      : L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
          maxZoom: 20,
        });

    nextTiles.addTo(map);
    tileLayerRef.current = nextTiles;
  }, [satelliteView]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.setView(flyToTarget.center, flyToTarget.zoom, { animate: true });
  }, [flyToTarget]);

  useEffect(() => {
    const map = mapRef.current;
    const markersGroup = markersLayerRef.current;
    const polygonsGroup = polygonsLayerRef.current;
    if (!map || !markersGroup || !polygonsGroup) return;

    markersGroup.clearLayers();
    polygonsGroup.clearLayers();

    const shouldCluster = currentZoom < 11 && listings.length > 3;

    if (shouldCluster) {
      const buckets = clusterListings(listings, currentZoom);
      buckets.forEach((bucket) => {
        if (bucket.items.length === 1) {
          const item = bucket.items[0];
          const isActive = item.id === activeListingId;
          const icon = L.divIcon({
            className: 'khajiit-price-pill-wrap',
            html: `<div style="
              display:inline-flex;align-items:center;gap:4px;
              padding:5px 10px;border-radius:9999px;font-weight:700;font-size:12px;
              white-space:nowrap;cursor:pointer;
              background:${isActive ? '#2563eb' : '#0f172a'};
              color:#ffffff;border:2px solid ${isActive ? '#7dd3fc' : '#ffffff'};
              box-shadow:0 4px 12px rgba(0,0,0,0.4);
            ">${formatPillPrice(item.price)}</div>`,
            iconSize: [74, 28],
            iconAnchor: [37, 14],
          });

          const marker = L.marker([item.latitude, item.longitude], { icon });
          marker.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            selectCbRef.current(item.id);
            map.setView([item.latitude, item.longitude], 16, { animate: true });
          });
          marker.on('mouseover', () => hoverCbRef.current(item.id));
          marker.on('mouseout', () => hoverCbRef.current(null));
          marker.addTo(markersGroup);
        } else {
          const icon = L.divIcon({
            className: 'khajiit-cluster-pill-wrap',
            html: `<div style="
              display:inline-flex;align-items:center;gap:5px;
              padding:6px 12px;border-radius:9999px;font-weight:800;font-size:12px;
              white-space:nowrap;cursor:pointer;
              background:#2563eb;color:#ffffff;border:2px solid #ffffff;
              box-shadow:0 6px 16px rgba(37,99,235,0.45);
            "><span>${bucket.items.length} plots</span><span style="opacity:.85;font-weight:600">• ${formatPillPrice(bucket.minPrice)}+</span></div>`,
            iconSize: [120, 32],
            iconAnchor: [60, 16],
          });

          const marker = L.marker([bucket.lat, bucket.lng], { icon });
          marker.on('click', (e) => {
            L.DomEvent.stopPropagation(e);
            const bounds = L.latLngBounds(
              bucket.items.map((i) => [i.latitude, i.longitude] as [number, number])
            );
            map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
          });
          marker.addTo(markersGroup);
        }
      });
      return;
    }

    const showPolygon = currentZoom >= 15;

    listings.forEach((item) => {
      const isActive = item.id === activeListingId;
      const isGreat = item.valuation === 'GREAT_DEAL';

      if (showPolygon && item.propertyMeta?.boundaryPolygon?.length) {
        const poly = L.polygon(item.propertyMeta.boundaryPolygon, {
          color: isActive ? '#7dd3fc' : '#38bdf8',
          weight: isActive ? 3 : 2,
          opacity: isActive ? 1 : 0.85,
          fillColor: '#38bdf8',
          fillOpacity: isActive ? 0.16 : 0.05,
        });
        poly.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          selectCbRef.current(item.id);
        });
        poly.on('mouseover', () => hoverCbRef.current(item.id));
        poly.on('mouseout', () => hoverCbRef.current(null));
        poly.addTo(polygonsGroup);
      }

      const { latLng, anchor } = getEdgeAnchorLatLng(item, showPolygon);
      const bg = isActive ? '#2563eb' : isGreat ? '#059669' : '#0f172a';

      const icon = L.divIcon({
        className: 'khajiit-price-pill-wrap',
        html: `<div style="
          display:inline-flex;align-items:center;gap:4px;
          padding:5px 10px;border-radius:9999px;font-weight:700;font-size:12px;
          white-space:nowrap;cursor:pointer;transform-origin:bottom center;
          transform:${isActive ? 'scale(1.06)' : 'scale(1)'};
          transition:transform .15s;
          background:${bg};color:#ffffff;border:2px solid #ffffff;
          box-shadow:0 4px 12px rgba(0,0,0,0.45);
        ">${formatPillPrice(item.price)}</div>`,
        iconSize: [76, 28],
        iconAnchor: anchor,
      });

      const marker = L.marker(latLng, {
        icon,
        zIndexOffset: isActive ? 900 : 100,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        selectCbRef.current(item.id);
        if (currentZoom < 15) {
          map.setView([item.latitude, item.longitude], 16, { animate: true });
        }
      });
      marker.on('mouseover', () => hoverCbRef.current(item.id));
      marker.on('mouseout', () => hoverCbRef.current(null));
      marker.addTo(markersGroup);
    });
  }, [listings, activeListingId, currentZoom]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-Left Map Controls */}
      <div className="absolute top-3 left-3 z-[400] flex items-center gap-2 flex-wrap">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => setSatelliteView(!satelliteView)}
          className="rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md gap-1.5 text-xs font-semibold h-8 px-3"
        >
          <Layers size={14} className="text-accent" />
          {satelliteView ? 'Street Map' : 'Satellite View'}
        </Button>

        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => {
            const map = mapRef.current;
            if (!map || listings.length === 0) return;
            const bounds = L.latLngBounds(
              listings.map((l) => [l.latitude, l.longitude] as [number, number])
            );
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
          }}
          className="rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md gap-1.5 text-xs font-semibold h-8 px-3"
        >
          <LocateFixed size={14} />
          Fit Plots
        </Button>
      </div>

      {/* Top-Center: Search This Area / Auto-Search with Visible Updating State */}
      <div className="absolute top-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-[400] flex items-center gap-2">
        {hasPendingPan && !autoSearch ? (
          <Button
            type="button"
            size="sm"
            onClick={onSearchThisArea}
            className="rounded-full bg-accent hover:bg-accent/90 text-white shadow-lg gap-1.5 text-xs font-bold h-8 px-4"
          >
            <RefreshCw size={13} className={isUpdating ? 'animate-spin' : ''} />
            Search this area
          </Button>
        ) : (
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-background/95 backdrop-blur-md border border-border shadow-md text-xs font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSearch}
              onChange={(e) => onToggleAutoSearch(e.target.checked)}
              className="rounded border-border accent-blue-600 cursor-pointer"
            />
            <span className="hidden sm:inline">Search as map moves</span>
            <span
              className={`font-semibold transition-colors ${
                isUpdating ? 'text-accent animate-pulse' : 'text-muted-foreground'
              }`}
            >
              • {isUpdating ? 'Updating…' : `${resultCount} in view`}
            </span>
          </label>
        )}
      </div>

      {/* Bottom Zoom Hint */}
      <div className="absolute bottom-4 left-3 z-[400] px-3 py-1.5 rounded-full bg-background/90 backdrop-blur-md border border-border shadow-sm text-[11px] font-medium text-muted-foreground">
        {currentZoom >= 15
          ? 'Showing plot outlines (Zoom ≥ 15)'
          : `Zoom in (${currentZoom}/15) to inspect plot outlines`}
      </div>
    </div>
  );
}
