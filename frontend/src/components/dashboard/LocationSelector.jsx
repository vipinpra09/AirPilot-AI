import { useState } from 'react';
import { LocateFixed, MapPin, Search } from 'lucide-react';
import { PRESET_CITIES, useLocationContext } from '../../contexts/LocationContext';
import { useLocationSearch } from '../../hooks/useAirQuality';
import { useDebounce } from '../../hooks/useDebounce';

export function LocationSelector() {
  const { location, setLocation, detectCurrentLocation, geoLoading, geoError } = useLocationContext();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const debounced = useDebounce(query, 350);
  const { data: searchData, isFetching } = useLocationSearch(debounced);

  const results = searchData?.results || [];

  const handleSelect = (item) => {
    setLocation(item);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="relative w-full">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder={`Monitoring ${location.name} — Search any city...`}
            aria-label="Search location"
            className="w-full rounded-xl border border-slate-200/90 bg-[#F2F7FA]/85 py-2 pl-10 pr-3.5 text-sm text-[#0B2239] placeholder:text-slate-500 shadow-2xs transition-all focus:border-[#167D8D] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#167D8D]/15"
          />
        </div>

        <button
          type="button"
          onClick={detectCurrentLocation}
          disabled={geoLoading}
          title="Use my current location"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2239] shadow-2xs hover:border-[#167D8D]/40 hover:bg-[#F2F7FA] transition-all cursor-pointer disabled:opacity-50"
        >
          <LocateFixed className="h-4 w-4 text-[#167D8D]" />
          <span className="hidden sm:inline">{geoLoading ? 'Locating...' : 'Locate Me'}</span>
        </button>
      </div>

      {geoError && <p className="mt-1 text-[11px] text-amber-700">{geoError}</p>}

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-40 mt-2 rounded-2xl border border-slate-200/90 bg-white/98 p-2 shadow-xl backdrop-blur-md max-h-76 overflow-y-auto">
            {query.trim().length >= 2 ? (
              <div className="space-y-1">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  {isFetching ? 'Searching global stations...' : 'Search Results'}
                </p>
                {!isFetching && results.length === 0 && (
                  <p className="px-2.5 py-2.5 text-xs text-slate-500">No matching locations found.</p>
                )}
                {results.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[#F2F7FA] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <MapPin className="h-4 w-4 text-[#167D8D] shrink-0" />
                      <span className="truncate font-medium text-[#0B2239]">{item.displayName}</span>
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {Number(item.latitude).toFixed(2)}, {Number(item.longitude).toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Quick Cities
                </p>
                {PRESET_CITIES.map((city) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => handleSelect(city)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-[#F2F7FA] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[#167D8D] shrink-0" />
                      <span className="font-medium text-[#0B2239]">{city.name}</span>
                    </span>
                    {location.name === city.name && (
                      <span className="rounded-full bg-[#167D8D]/10 px-2 py-0.5 text-[10px] font-semibold text-[#167D8D]">
                        Active
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
