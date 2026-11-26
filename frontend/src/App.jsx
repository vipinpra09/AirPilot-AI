import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { LocationProvider } from './contexts/LocationContext';
import { queryClient } from './lib/queryClient';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LoadingState } from './components/common/LoadingState';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const OnboardingPage = lazy(() => import('./pages/OnboardingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AirQualityDetailsPage = lazy(() => import('./pages/AirQualityDetailsPage'));
const PollutionMapPage = lazy(() => import('./pages/PollutionMapPage'));
const AiAssistantPage = lazy(() => import('./pages/AiAssistantPage'));
const DailyPlannerPage = lazy(() => import('./pages/DailyPlannerPage'));
const IndoorAirAdvisorPage = lazy(() => import('./pages/IndoorAirAdvisorPage'));
const GreenCommutePage = lazy(() => import('./pages/GreenCommutePage'));
const ImpactTrackerPage = lazy(() => import('./pages/ImpactTrackerPage'));
const FamilyProfilesPage = lazy(() => import('./pages/FamilyProfilesPage'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageFallback() {
  return (
    <div className="p-6 max-w-6xl mx-auto">
      <LoadingState message="Loading page..." />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LocationProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />

                <Route element={<AppShell />}>
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/air-quality" element={<AirQualityDetailsPage />} />
                  <Route path="/map" element={<PollutionMapPage />} />
                  <Route path="/assistant" element={<AiAssistantPage />} />
                  <Route path="/planner" element={<DailyPlannerPage />} />
                  <Route path="/indoor-advisor" element={<IndoorAirAdvisorPage />} />
                  <Route path="/green-commute" element={<GreenCommutePage />} />
                  <Route path="/impact" element={<ImpactTrackerPage />} />
                  <Route path="/family" element={<FamilyProfilesPage />} />
                  <Route path="/community" element={<CommunityPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </LocationProvider>
    </QueryClientProvider>
  );
}
