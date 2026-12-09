import React, { useState } from 'react';
import { ExternalLink, MapPin, Minus, Plus, CloudSun } from 'lucide-react';
import type { LiveWeather } from '../types/travel';

interface InteractiveCityMapProps {
  cityName: string;
  country: string;
  lat: number;
  lon: number;
  liveWeather?: LiveWeather;
  heightClass?: string;
}

function latLonToTileCoords(lat: number, lon: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const xExact = ((lon + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const yExact =
    ((1 -
      Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) /
      2) *
    n;
  return { xExact, yExact, n };
}

export const InteractiveCityMap: React.FC<InteractiveCityMapProps> = ({
  cityName,
  country,
  lat,
  lon,
  liveWeather,
  heightClass = 'h-56',
}) => {
  const [zoom, setZoom] = useState(12);
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const { xExact, yExact, n } = latLonToTileCoords(lat, lon, zoom);
  const centerX = Math.floor(xExact);
  const centerY = Math.floor(yExact);

  // Offset within center tile [0..1]
  const fracX = xExact - centerX;
  const fracY = yExact - centerY;

  // 3 columns (-1, 0, +1) x 2 rows (-1/0 or 0/+1) centered cleanly
  const cols = [-1, 0, 1];
  const rows = fracY < 0.5 ? [-1, 0] : [0, 1];

  // Pin position percentage across the 3x2 grid
  const pinLeftPct = ((1 + fracX) / 3) * 100;
  const rowIndex = rows[0] === -1 ? 1 + fracY : fracY;
  const pinTopPct = (rowIndex / 2) * 100;

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${cityName}, ${country}`
  )}`;

  return (
    <div className="border-2 border-slate-900 rounded-2xl overflow-hidden bg-sky-50">
      {/* Header Strip */}
      <div className="px-4 py-2 bg-amber-100 border-b-2 border-slate-900 flex flex-wrap items-center justify-between gap-2">
        <span className="font-display font-bold text-sm flex items-center gap-1.5 flex-wrap">
          <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
          <span>Interactive Map — {cityName}</span>
          {liveWeather && (
            <span className="bg-white border border-slate-900 rounded-full px-2 py-0.5 text-[11px] inline-flex items-center gap-1">
              <CloudSun className="w-3.5 h-3.5 text-amber-500" />
              {liveWeather.tempC}°C · {liveWeather.description}
            </span>
          )}
        </span>

        <a
          href={googleMapsUrl}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-extrabold text-sky-700 hover:underline flex items-center gap-1"
        >
          Open in Google Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Native DOM Slippy Tile Map (Zero iframe / Zero dark GPU box!) */}
      <div className={`relative w-full ${heightClass} overflow-hidden bg-sky-100 select-none`}>
        {tileErrorCount >= 6 ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center space-y-2 bg-gradient-to-br from-sky-100 to-emerald-100">
            <div className="text-3xl">🗺️</div>
            <div className="font-display font-bold text-base text-slate-900">
              {cityName}, {country} ({lat.toFixed(2)}°, {lon.toFixed(2)}°)
            </div>
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="cartoon-btn bg-yellow-300 px-4 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1"
            >
              View Live Map in Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="w-full h-full grid grid-cols-3 grid-rows-2">
            {rows.map((dy) =>
              cols.map((dx) => {
                const tx = ((centerX + dx) % n + n) % n;
                const ty = Math.min(Math.max(0, centerY + dy), n - 1);
                return (
                  <img
                    key={`${zoom}-${tx}-${ty}`}
                    src={`https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${ty}/${tx}`}
                    alt=""
                    draggable={false}
                    referrerPolicy="no-referrer"
                    onError={() => setTileErrorCount((c) => c + 1)}
                    className="w-full h-full object-cover block"
                  />
                );
              })
            )}
          </div>
        )}

        {/* City Pin Marker */}
        <div
          style={{
            left: `${Math.min(88, Math.max(12, pinLeftPct))}%`,
            top: `${Math.min(82, Math.max(18, pinTopPct))}%`,
          }}
          className="absolute -translate-x-1/2 -translate-y-full pointer-events-none flex flex-col items-center"
        >
          <div className="bg-yellow-300 border-2 border-slate-900 rounded-full px-2.5 py-0.5 text-[11px] font-black shadow-[2px_2px_0px_#0f172a] whitespace-nowrap mb-0.5">
            📍 {cityName}
          </div>
          <div className="w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-slate-900 shadow-sm" />
        </div>

        {/* Zoom Controls */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Zoom in map"
            onClick={() => setZoom((z) => Math.min(15, z + 1))}
            className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom out map"
            onClick={() => setZoom((z) => Math.max(8, z - 1))}
            className="cartoon-btn bg-white w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Attribution */}
        <div className="absolute bottom-1.5 left-2 bg-white/90 border border-slate-900 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
          © Esri · Zoom {zoom}
        </div>
      </div>
    </div>
  );
};
