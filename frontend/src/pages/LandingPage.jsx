import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  Layers,
  Leaf,
  Map,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';

const FEATURES = [
  {
    icon: Activity,
    accent: 'bg-[#167D8D]/12 text-[#167D8D]',
    title: 'Authentic CPCB AQI Engine',
    description:
      'Computes India CPCB National Air Quality Index sub-indices from live OpenAQ ground stations and Open-Meteo atmospheric models without ever inventing missing pollutants.',
  },
  {
    icon: CalendarClock,
    accent: 'bg-sky-500/12 text-sky-700',
    title: 'AI Daily Routine Planner',
    description:
      'Transforms AQI forecasts, weather dispersion, and your household schedule into explainable morning, afternoon, evening, and night plans.',
  },
  {
    icon: Bot,
    accent: 'bg-emerald-500/12 text-emerald-700',
    title: 'Ask AirPilot Chatbot',
    description:
      'Grounded conversational AI powered by Google Gemini with live air quality context, safe Markdown answers, and deterministic fallbacks.',
  },
  {
    icon: Leaf,
    accent: 'bg-teal-500/12 text-teal-700',
    title: 'Green Commute & Impact',
    description:
      'Balances personal inhaled PM2.5 exposure against CO₂e emissions—never telling you to walk through hazardous smog just to cut emissions.',
  },
];

const QUICK_MODULES = [
  { to: '/dashboard', label: 'Live AQI Dashboard', icon: Activity },
  { to: '/map', label: 'Pollution Map', icon: Map },
  { to: '/assistant', label: 'Ask AirPilot AI', icon: Bot },
  { to: '/planner', label: 'Daily Planner', icon: CalendarClock },
  { to: '/green-commute', label: 'Green Commute', icon: Leaf },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen text-[#0F2740]">
      <header className="border-b border-slate-200/75 bg-white/85 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="hover:opacity-90 transition-opacity">
            <BrandLogo size="md" showSubtitle />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <Link to="/dashboard" className="hover:text-[#167D8D] transition-colors">Dashboard</Link>
            <Link to="/map" className="hover:text-[#167D8D] transition-colors">Pollution Map</Link>
            <Link to="/planner" className="hover:text-[#167D8D] transition-colors">Daily Planner</Link>
            <Link to="/assistant" className="hover:text-[#167D8D] transition-colors">Ask AirPilot</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/onboarding">
              <Button variant="ghost" size="sm">Household Setup</Button>
            </Link>
            <Link to="/dashboard">
              <Button size="sm">
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden py-14 sm:py-20 lg:py-24">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[46rem] rounded-full bg-gradient-to-tr from-[#167D8D]/15 via-[#5CD0B7]/18 to-sky-400/10 blur-3xl" />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="lg:col-span-7 space-y-6 text-center lg:text-left"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-[#167D8D]/25 bg-white/85 px-4 py-1.5 text-xs font-semibold text-[#0F5E6B] shadow-2xs">
                  <ShieldCheck className="h-4 w-4 text-[#167D8D]" />
                  Environmental Intelligence for Families & Communities
                </span>

                <h1 className="text-4xl font-extrabold tracking-tight text-[#0B2239] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                  Understand Your Air.{' '}
                  <span className="bg-gradient-to-r from-[#167D8D] via-[#1B9AAA] to-[#3CC6AA] bg-clip-text text-transparent">
                    Protect Your Tomorrow.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                  AirPilot AI fuses live ground-station pollution readings, atmospheric dispersion forecasts, and Google Gemini
                  into clear, personalized guidance—for healthier homes, safer commutes, and measurable impact.
                </p>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                  <Link to="/dashboard">
                    <Button size="lg">
                      Open Live Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/assistant">
                    <Button variant="outline" size="lg">
                      <Bot className="h-4 w-4 text-[#167D8D]" />
                      Ask AirPilot AI
                    </Button>
                  </Link>
                </div>

                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#167D8D]" /> Indian CPCB NAQI Standard
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#167D8D]" /> OpenAQ v3 & Open-Meteo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#167D8D]" /> Instant Open Access
                  </span>
                </div>
              </motion.div>

              {/* Atmospheric Command Preview Card */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.1 }}
                className="lg:col-span-5"
              >
                <div className="rounded-3xl bg-gradient-to-br from-[#0B2239] via-[#123958] to-[#167D8D] p-6 text-white shadow-2xl shadow-[#0B2239]/20 border border-white/10">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/12">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-[#7CEAD2]">
                        3-Layer Intelligence Engine
                      </p>
                      <p className="text-sm font-semibold text-white/95 mt-0.5">From Raw Sensors to Daily Decisions</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-[#7CEAD2]">
                      <Sparkles className="h-3 w-3" /> Live Ready
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#7CEAD2]">Layer 1 • Data Engine</span>
                        <span className="text-white/75">OpenAQ + Open-Meteo</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200">
                        Strict separation between ground-station measurements and atmospheric forecasts.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#7CEAD2]">Layer 2 • Deterministic Core</span>
                        <span className="text-white/75">CPCB NAQI + Emissions</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200">
                        Official 3-pollutant sufficiency rules, freshness checks, and safety thresholds.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#7CEAD2]">Layer 3 • Gemini Synthesis</span>
                        <span className="text-white/75">Schema-Validated JSON</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200">
                        Personalized daily schedules, indoor guidance, and chat grounded in real context.
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {QUICK_MODULES.map(({ to, label, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-medium text-white transition-colors"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#7CEAD2]" />
                        {label}
                      </Link>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Feature Grid */}
            <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, accent, title, description }) => (
                <Card key={title} interactive>
                  <CardContent className="p-6 space-y-3.5">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-bold text-[#0B2239]">{title}</h2>
                    <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Scientific Rigor Banner */}
            <Card className="mt-12 overflow-hidden bg-gradient-to-r from-[#0B2239] via-[#123B5B] to-[#167D8D] text-white border-none shadow-lg">
              <CardContent className="p-8 sm:p-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#7CEAD2]">
                    <Layers className="h-4 w-4" />
                    Transparent Environmental Computing
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold">Built with Scientific & Engineering Rigor</h2>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    Every calculation is traceable: Indian CPCB NAQI breakpoints, verified data-source attribution,
                    transparent transport emission factors, and deterministic fallbacks when AI is offline.
                  </p>
                </div>
                <ul className="space-y-2.5 text-sm shrink-0">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#7CEAD2]" /> Measured vs. Modeled clearly labeled
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#7CEAD2]" /> Exposure separated from emissions
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[#7CEAD2]" /> Zero-login instant workspace
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/75 py-8">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span>• Understand Your Air. Protect Your Tomorrow.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="hover:text-[#167D8D] transition-colors">Dashboard</Link>
            <Link to="/community" className="hover:text-[#167D8D] transition-colors">Community</Link>
            <Link to="/settings" className="hover:text-[#167D8D] transition-colors">Settings</Link>
            <span className="inline-flex items-center gap-1 text-slate-400">
              <Compass className="h-3.5 w-3.5" /> CPCB NAQI
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
