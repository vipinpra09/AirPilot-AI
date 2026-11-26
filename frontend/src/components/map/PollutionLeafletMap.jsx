import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import { getAqiVisuals } from '../../lib/aqiUtils';

// Ensure default Leaflet icons resolve if standard markers are used
if (L?.Icon?.Default?.prototype?._getIconUrl) {
  delete L.Icon.Default.prototype._getIconUrl;
}

function toFiniteCoord(value) {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function RecenterMap({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
    map.setView([lat, lon], map.getZoom(), { animate: true });
  }, [lat, lon, map]);
  return null;
}

export function PollutionLeafletMap({ location, stations = [], primaryAqi, communityReports = [] }) {
  const lat = toFiniteCoord(location?.latitude) ?? 28.6139;
  const lon = toFiniteCoord(location?.longitude) ?? 77.209;
  const primaryColor = getAqiVisuals(primaryAqi).hex;

  const validStations = (Array.isArray(stations) ? stations : []).filter(
    (st) => toFiniteCoord(st?.latitude) !== null && toFiniteCoord(st?.longitude) !== null
  );
  const validReports = (Array.isArray(communityReports) ? communityReports : []).filter(
    (rep) => toFiniteCoord(rep?.latitude) !== null && toFiniteCoord(rep?.longitude) !== null
  );

  return (
    <div className="relative h-[500px] w-full overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
      <MapContainer center={[lat, lon]} zoom={11} scrollWheelZoom className="h-full w-full">
        <RecenterMap lat={lat} lon={lon} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Selected Location Marker */}
        <CircleMarker
          center={[lat, lon]}
          radius={14}
          pathOptions={{ color: '#0B2239', fillColor: primaryColor, fillOpacity: 0.78, weight: 2.5 }}
        >
          <Popup>
            <div className="text-xs space-y-1">
              <p className="font-bold text-[#0B2239]">{location?.name || 'Selected Location'}</p>
              <p>Primary CPCB AQI: {primaryAqi ?? 'Unavailable'}</p>
            </div>
          </Popup>
        </CircleMarker>

        {/* Measured OpenAQ Ground Stations */}
        {validStations.map((st, idx) => (
          <CircleMarker
            key={st.stationId ?? `station-${idx}`}
            center={[Number(st.latitude), Number(st.longitude)]}
            radius={9}
            pathOptions={{
              color: '#167D8D',
              fillColor: getAqiVisuals(st.cpcb?.aqi).hex,
              fillOpacity: 0.9,
              weight: 2,
            }}
          >
            <Popup>
              <div className="text-xs space-y-1">
                <p className="font-bold text-[#0B2239]">{st.name}</p>
                <p className="text-emerald-700 font-medium">Measured Station ({st.provider})</p>
                <p>Sub-Index / AQI: {st.cpcb?.aqi ?? 'N/A'}</p>
                <p>PM2.5: {st.pollutants?.pm25 ?? 'N/A'} µg/m³</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}

        {/* Unverified Community Reports */}
        {validReports.map((rep, idx) => (
          <CircleMarker
            key={rep.id ?? `report-${idx}`}
            center={[Number(rep.latitude), Number(rep.longitude)]}
            radius={7}
            pathOptions={{
              color: '#EA580C',
              fillColor: '#F59E0B',
              fillOpacity: 0.85,
              weight: 2,
              dashArray: '3 3',
            }}
          >
            <Popup>
              <div className="text-xs space-y-1 max-w-[200px]">
                <p className="font-bold text-[#0B2239]">{rep.title}</p>
                <p className="text-amber-700 font-medium">Community Observation (Unverified)</p>
                <p>{rep.location_name}</p>
                <p className="text-slate-600">{rep.description}</p>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {/* Floating Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-xl border border-slate-200/90 bg-white/92 px-3 py-2 text-[11px] text-[#0B2239] shadow-md backdrop-blur-sm space-y-1">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border-2 border-[#0B2239]" style={{ backgroundColor: primaryColor }} />
          <span className="font-semibold">Selected Location</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#167D8D] bg-emerald-500" />
          <span>OpenAQ Station</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border border-dashed border-orange-600 bg-amber-400" />
          <span>Community Report</span>
        </div>
      </div>
    </div>
  );
}
