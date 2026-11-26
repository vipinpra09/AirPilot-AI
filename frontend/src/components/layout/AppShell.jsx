import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Activity,
  Award,
  Bot,
  CalendarClock,
  Home,
  LayoutDashboard,
  Leaf,
  Map,
  MapPin,
  Menu,
  MessageSquareHeart,
  Settings,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { useLocationContext } from '../../contexts/LocationContext';
import { cn } from '../../lib/utils';
import { BrandLogo } from '../common/BrandLogo';
import { LocationSelector } from '../dashboard/LocationSelector';

const NAV_GROUPS = [
  {
    heading: 'Monitor',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/air-quality', label: 'Air Quality Details', icon: Activity },
      { to: '/map', label: 'Pollution Map', icon: Map },
    ],
  },
  {
    heading: 'AI Intelligence',
    items: [
      { to: '/assistant', label: 'Ask AirPilot AI', icon: Bot },
      { to: '/planner', label: 'Daily Planner', icon: CalendarClock },
      { to: '/indoor-advisor', label: 'Indoor Air Advisor', icon: Home },
    ],
  },
  {
    heading: 'Action & Community',
    items: [
      { to: '/green-commute', label: 'Green Commute', icon: Leaf },
      { to: '/impact', label: 'Impact Tracker', icon: Award },
      { to: '/community', label: 'Community Reports', icon: MessageSquareHeart },
    ],
  },
  {
    heading: 'Household',
    items: [
      { to: '/family', label: 'Family Profiles', icon: Users },
      { to: '/onboarding', label: 'Quick Setup', icon: SlidersHorizontal },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function TirangaEdgeStrip() {
  return (
    <div className="pointer-events-none absolute inset-y-0 left-0 w-1.5 flex flex-col z-20" aria-hidden="true">
      <div className="flex-1 bg-[#FF9933]" />
      <div className="flex-1 bg-white border-y border-slate-200/70" />
      <div className="flex-1 bg-[#138808]" />
    </div>
  );
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { location } = useLocationContext();

  const renderLinks = (onClick) => (
    <nav className="relative space-y-5 px-3.5 py-4" aria-label="Main navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#000080]/55">
            {group.heading}
          </p>
          {group.items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClick}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-all duration-150',
                  isActive
                    ? 'bg-gradient-to-r from-[#000080] to-[#1A3B9C] text-white shadow-sm shadow-[#000080]/25'
                    : 'text-slate-700 hover:bg-[#FF9933]/12 hover:text-[#0B2239]'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105',
                      isActive ? 'text-[#FF9933]' : 'text-[#000080]/60 group-hover:text-[#138808]'
                    )}
                  />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );

  const renderMonitoringFooter = () => (
    <div className="p-3.5 bg-gradient-to-b from-white/70 to-[#138808]/25 border-t border-[#138808]/20">
      <div className="rounded-2xl bg-gradient-to-br from-[#138808] to-[#0A5A04] p-3.5 text-white shadow-sm border border-white/15">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#FFE0B2]">
          <span className="h-2 w-2 rounded-full bg-[#FF9933] animate-pulse" />
          Active Monitoring
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-bold truncate">
          <MapPin className="h-3.5 w-3.5 text-[#FF9933] shrink-0" />
          <span className="truncate">{location?.name || 'New Delhi'}</span>
        </p>
        <p className="mt-1 text-[10px] text-emerald-100/90">CPCB India NAQI • Gemini AI</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-[#0F2740] flex flex-col lg:flex-row">
      {/* Desktop Sidebar — Indian Tiranga Style (Saffron -> White/Chakra -> Green) */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/85 bg-gradient-to-b from-[#FF9933]/25 via-white via-48% to-[#138808]/25 backdrop-blur-md overflow-hidden">
        <TirangaEdgeStrip />

        <div className="flex items-center pl-6 pr-5 py-4.5 bg-gradient-to-b from-[#FF9933]/28 to-white/75 border-b border-[#FF9933]/25">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo size="md" showSubtitle />
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto pl-1.5 bg-white/88">{renderLinks()}</div>

        <div className="pl-1.5">{renderMonitoringFooter()}</div>
      </aside>

      {/* Mobile Drawer — Indian Tiranga Style */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B2239]/45 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-76 max-w-full flex-col bg-gradient-to-b from-[#FF9933]/25 via-white via-48% to-[#138808]/25 shadow-2xl overflow-hidden">
            <TirangaEdgeStrip />
            <div className="flex items-center justify-between pl-6 pr-4 py-4 bg-gradient-to-b from-[#FF9933]/28 to-white/75 border-b border-[#FF9933]/25">
              <Link to="/" onClick={() => setMobileOpen(false)}>
                <BrandLogo size="sm" showSubtitle />
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl p-1.5 text-[#0B2239] hover:bg-white/80 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pl-1.5 bg-white/90">{renderLinks(() => setMobileOpen(false))}</div>
            <div className="pl-1.5">{renderMonitoringFooter()}</div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              <button
                type="button"
                aria-label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-[#0B2239] hover:bg-slate-50 cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link to="/">
                <BrandLogo size="sm" />
              </Link>
            </div>

            <div className="flex-1 max-w-2xl">
              <LocationSelector />
            </div>

            <div className="hidden xl:flex items-center gap-2 rounded-full border border-[#167D8D]/20 bg-[#167D8D]/8 px-3 py-1.5 text-xs font-semibold text-[#0F5E6B]">
              <span className="h-2 w-2 rounded-full bg-[#138808]" />
              CPCB NAQI Live
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
