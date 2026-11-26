import { Compass, Droplets, Thermometer, Wind } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';

export function WeatherStrip({ weather }) {
  if (!weather) return null;

  const metrics = [
    {
      label: 'Temperature',
      value: weather.temperatureC !== null ? `${weather.temperatureC} °C` : 'N/A',
      icon: Thermometer,
      tone: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Humidity',
      value: weather.humidityPct !== null ? `${weather.humidityPct}%` : 'N/A',
      icon: Droplets,
      tone: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Wind Speed',
      value: weather.windSpeedKmh !== null ? `${weather.windSpeedKmh} km/h` : 'N/A',
      icon: Wind,
      tone: 'bg-teal-50 text-[#167D8D]',
    },
    {
      label: 'Wind Direction',
      value:
        weather.windDirectionDeg !== null
          ? `${weather.windCardinal} (${weather.windDirectionDeg}°)`
          : 'N/A',
      icon: Compass,
      tone: 'bg-indigo-50 text-indigo-600',
    },
  ];

  return (
    <Card>
      <CardContent className="p-4 sm:p-5 space-y-3.5">
        <div className="grid gap-3.5 grid-cols-2 lg:grid-cols-4">
          {metrics.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="flex items-center gap-3 rounded-xl bg-[#F2F7FA]/80 p-3 border border-slate-100">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">{label}</p>
                <p className="text-sm font-bold text-[#0B2239] truncate tabular-nums">{value}</p>
              </div>
            </div>
          ))}
        </div>
        {weather.dispersionHint && (
          <p className="text-xs text-slate-600 border-t border-slate-100 pt-2.5 leading-relaxed">
            <strong className="text-[#0B2239]">Atmospheric Dispersion:</strong> {weather.dispersionHint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
