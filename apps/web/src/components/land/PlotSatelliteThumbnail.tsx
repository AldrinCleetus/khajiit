import { useMemo, useState } from 'react';
import { Camera, Satellite } from 'lucide-react';

interface PlotSatelliteThumbnailProps {
  latitude: number;
  longitude: number;
  polygon?: [number, number][] | null;
  fallbackPhotoUrl: string;
  photoCount: number;
  isActive?: boolean;
  alt: string;
}

const VIEW_W = 360;
const VIEW_H = 225; // 16:10 ratio

function latLngToWorldPx(lat: number, lng: number, zoom: number): [number, number] {
  const worldSize = 256 * Math.pow(2, zoom);
  const x = ((lng + 180) / 360) * worldSize;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const clampedSin = Math.max(-0.9999, Math.min(0.9999, sinLat));
  const y = (0.5 - Math.log((1 + clampedSin) / (1 - clampedSin)) / (4 * Math.PI)) * worldSize;
  return [x, y];
}

export function PlotSatelliteThumbnail({
  latitude,
  longitude,
  polygon,
  fallbackPhotoUrl,
  photoCount,
  isActive = false,
  alt,
}: PlotSatelliteThumbnailProps) {
  const [showPhoto, setShowPhoto] = useState(false);

  const layout = useMemo(() => {
    const pts = polygon && polygon.length >= 3 ? polygon : null;

    let centerLat = latitude;
    let centerLng = longitude;
    let zoom = 17;

    if (pts) {
      const lats = pts.map((p) => p[0]);
      const lngs = pts.map((p) => p[1]);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      centerLat = (minLat + maxLat) / 2;
      centerLng = (minLng + maxLng) / 2;

      for (let z = 18; z >= 15; z--) {
        const [x1, y1] = latLngToWorldPx(maxLat, minLng, z);
        const [x2, y2] = latLngToWorldPx(minLat, maxLng, z);
        const spanX = Math.abs(x2 - x1);
        const spanY = Math.abs(y2 - y1);
        if (spanX <= VIEW_W * 0.65 && spanY <= VIEW_H * 0.65) {
          zoom = z;
          break;
        }
        zoom = z;
      }
    }

    const [cx, cy] = latLngToWorldPx(centerLat, centerLng, zoom);
    const leftPx = cx - VIEW_W / 2;
    const topPx = cy - VIEW_H / 2;

    const txMin = Math.floor(leftPx / 256);
    const txMax = Math.floor((leftPx + VIEW_W) / 256);
    const tyMin = Math.floor(topPx / 256);
    const tyMax = Math.floor((topPx + VIEW_H) / 256);

    const tiles: {
      url: string;
      leftPct: number;
      topPct: number;
      widthPct: number;
      heightPct: number;
      key: string;
    }[] = [];
    for (let tx = txMin; tx <= txMax; tx++) {
      for (let ty = tyMin; ty <= tyMax; ty++) {
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${ty}/${tx}`,
          leftPct: ((tx * 256 - leftPx) / VIEW_W) * 100,
          topPct: ((ty * 256 - topPx) / VIEW_H) * 100,
          widthPct: (256 / VIEW_W) * 100,
          heightPct: (256 / VIEW_H) * 100,
        });
      }
    }

    const svgPoints = pts
      ? pts
          .map(([pLat, pLng]) => {
            const [px, py] = latLngToWorldPx(pLat, pLng, zoom);
            return `${(px - leftPx).toFixed(1)},${(py - topPx).toFixed(1)}`;
          })
          .join(' ')
      : null;

    return { tiles, svgPoints };
  }, [latitude, longitude, polygon]);

  return (
    <div className="relative w-full h-full bg-slate-900 overflow-hidden select-none">
      <img
        src={fallbackPhotoUrl}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
          showPhoto ? 'opacity-100 z-20' : 'opacity-40 z-0'
        }`}
        loading="lazy"
      />

      {!showPhoto && (
        <div className="absolute inset-0 z-10 overflow-hidden">
          {layout.tiles.map((tile) => (
            <img
              key={tile.key}
              src={tile.url}
              alt=""
              draggable={false}
              loading="lazy"
              style={{
                position: 'absolute',
                left: `${tile.leftPct}%`,
                top: `${tile.topPct}%`,
                width: `${tile.widthPct}%`,
                height: `${tile.heightPct}%`,
                maxWidth: 'none',
              }}
            />
          ))}

          {layout.svgPoints ? (
            <svg
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <polygon
                points={layout.svgPoints}
                fill={isActive ? 'rgba(56, 189, 248, 0.16)' : 'rgba(56, 189, 248, 0.06)'}
                stroke={isActive ? '#7dd3fc' : '#38bdf8'}
                strokeWidth={isActive ? '2.5' : '2'}
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-3.5 h-3.5 rounded-full bg-sky-400 border-2 border-white shadow-md" />
            </div>
          )}
        </div>
      )}

      {photoCount > 0 && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowPhoto((prev) => !prev);
          }}
          title={showPhoto ? 'Switch to satellite plot view' : 'View seller photos'}
          className="absolute bottom-2 right-2 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/90 hover:bg-black text-white text-[10px] font-semibold border border-white/15 backdrop-blur-sm transition-colors cursor-pointer shadow-sm"
        >
          {showPhoto ? (
            <>
              <Satellite size={11} className="text-sky-400" />
              <span>Satellite</span>
            </>
          ) : (
            <>
              <Camera size={11} className="text-amber-300" />
              <span>
                {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
