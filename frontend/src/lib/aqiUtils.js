export const CPCB_AQI_BANDS = [
  { key: 'good', label: 'Good', min: 0, max: 50, textColor: 'text-emerald-800', bgClass: 'bg-emerald-50 border-emerald-200', badgeClass: 'bg-emerald-600 text-white', hex: '#15803D' },
  { key: 'satisfactory', label: 'Satisfactory', min: 51, max: 100, textColor: 'text-lime-800', bgClass: 'bg-lime-50 border-lime-200', badgeClass: 'bg-lime-600 text-white', hex: '#65A30D' },
  { key: 'moderately_polluted', label: 'Moderately Polluted', min: 101, max: 200, textColor: 'text-amber-800', bgClass: 'bg-amber-50 border-amber-200', badgeClass: 'bg-amber-500 text-white', hex: '#CA8A04' },
  { key: 'poor', label: 'Poor', min: 201, max: 300, textColor: 'text-orange-800', bgClass: 'bg-orange-50 border-orange-200', badgeClass: 'bg-orange-600 text-white', hex: '#EA580C' },
  { key: 'very_poor', label: 'Very Poor', min: 301, max: 400, textColor: 'text-red-800', bgClass: 'bg-red-50 border-red-200', badgeClass: 'bg-red-600 text-white', hex: '#DC2626' },
  { key: 'severe', label: 'Severe', min: 401, max: 500, textColor: 'text-rose-900', bgClass: 'bg-rose-50 border-rose-300', badgeClass: 'bg-rose-900 text-white', hex: '#881337' },
];

export function getAqiVisuals(aqi) {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return {
      key: 'unavailable',
      label: 'Unavailable',
      textColor: 'text-slate-600',
      bgClass: 'bg-slate-50 border-slate-200',
      badgeClass: 'bg-slate-500 text-white',
      hex: '#64748B',
    };
  }
  const n = Math.max(0, Math.round(Number(aqi)));
  return CPCB_AQI_BANDS.find((b) => n <= b.max) || CPCB_AQI_BANDS[CPCB_AQI_BANDS.length - 1];
}

export const POLLUTANT_META = {
  pm25: { label: 'PM2.5', fullName: 'Fine Particulate Matter', unit: 'µg/m³', safeLimit24h: 60 },
  pm10: { label: 'PM10', fullName: 'Coarse Particulate Matter', unit: 'µg/m³', safeLimit24h: 100 },
  no2: { label: 'NO₂', fullName: 'Nitrogen Dioxide', unit: 'µg/m³', safeLimit24h: 80 },
  so2: { label: 'SO₂', fullName: 'Sulphur Dioxide', unit: 'µg/m³', safeLimit24h: 80 },
  co: { label: 'CO', fullName: 'Carbon Monoxide', unit: 'mg/m³', safeLimit24h: 2.0 },
  o3: { label: 'O₃', fullName: 'Ground-level Ozone', unit: 'µg/m³', safeLimit24h: 100 },
};

export function formatTimestamp(ts) {
  if (!ts) return 'Unavailable';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return 'Unavailable';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
