import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Layers, CheckCircle2 } from 'lucide-react';

interface ListingLocationMapProps {
  isPlot?: boolean;
  locationName: string;
  center: [number, number];
  polygonCoordinates?: [number, number][] | null;
  mappedAreaSqFt?: number | null;
}

export function ListingLocationMap({
  isPlot = false,
  locationName,
  center,
  polygonCoordinates,
  mappedAreaSqFt,
}: ListingLocationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const [satelliteView, setSatelliteView] = useState(isPlot);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // @ts-expect-error leaflet icon override
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
      iconUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
      shadowUrl:
        'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    });

    const hasPoly = Boolean(isPlot && polygonCoordinates && polygonCoordinates.length >= 3);
    const map = L.map(mapContainerRef.current, {
      center,
      zoom: isPlot ? 17 : 15,
      zoomControl: false,
      scrollWheelZoom: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const initialTiles = L.tileLayer(
      isPlot
        ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      {
        attribution: isPlot ? 'Esri, Maxar' : '&copy; CARTO &copy; OpenStreetMap',
        maxZoom: 19,
      }
    );
    initialTiles.addTo(map);
    tileLayerRef.current = initialTiles;

    if (hasPoly && polygonCoordinates) {
      const polygon = L.polygon(polygonCoordinates, {
        color: '#38bdf8',
        weight: 2,
        fillColor: '#38bdf8',
        fillOpacity: 0.08,
      }).addTo(map);

      polygonCoordinates.forEach((pt) => {
        const icon = L.divIcon({
          className: 'plot-vertex-pin',
          html: `<div style="
            width: 12px;
            height: 12px;
            border-radius: 50%;
            background: #2563eb;
            border: 2px solid #ffffff;
            box-shadow: 0 2px 5px rgba(0,0,0,0.4);
          "></div>`,
          iconSize: [12, 12],
          iconAnchor: [6, 6],
        });
        L.marker(pt, { icon }).addTo(map);
      });

      map.fitBounds(polygon.getBounds(), { padding: [50, 50] });
    } else {
      L.marker(center).addTo(map);
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [center, isPlot, polygonCoordinates]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const newTiles = satelliteView
      ? L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          { attribution: 'Esri, Maxar', maxZoom: 19 }
        )
      : L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; CARTO &copy; OpenStreetMap',
          maxZoom: 19,
        });

    newTiles.addTo(map);
    tileLayerRef.current = newTiles;
  }, [satelliteView]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <MapPin size={20} className="text-accent" />
          {isPlot ? 'Exact Plot Boundaries & Satellite View' : 'Property Location'}
        </h2>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setSatelliteView(!satelliteView)}
          className="rounded-pill gap-1.5 text-xs h-8"
        >
          <Layers size={13} />
          {satelliteView ? 'Street Map' : 'Satellite View'}
        </Button>
      </div>

      <div className="relative w-full h-[340px] rounded-2xl overflow-hidden border border-border shadow-inner">
        <div ref={mapContainerRef} className="w-full h-full z-0" />

        <div className="absolute top-3 left-3 z-[400] flex items-center gap-2">
          {isPlot && polygonCoordinates?.length ? (
            <Badge className="bg-background/95 backdrop-blur-md text-foreground border border-border shadow-md gap-1.5 py-1 px-3 text-xs font-semibold">
              <CheckCircle2 size={14} className="text-emerald-500" />
              Verified Plot Boundary
              {mappedAreaSqFt ? ` (${mappedAreaSqFt.toLocaleString('en-IN')} sq.ft)` : ''}
            </Badge>
          ) : (
            <Badge className="bg-background/95 backdrop-blur-md text-foreground border border-border shadow-md gap-1.5 py-1 px-3 text-xs font-semibold">
              <MapPin size={14} className="text-accent" />
              {locationName}
            </Badge>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 z-[400] flex justify-between items-center px-3 py-1.5 rounded-xl bg-background/90 backdrop-blur-md border border-border text-[11px] text-muted-foreground shadow-sm">
          <span>
            {isPlot
              ? 'Satellite boundary captured via Khajiit plot drawer'
              : 'Exact property coordinates'}
          </span>
          <span className="font-semibold text-foreground/80">{locationName}</span>
        </div>
      </div>
    </div>
  );
}
