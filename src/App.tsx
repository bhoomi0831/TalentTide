import { AnimatePresence } from 'motion/react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { HrDataProvider } from './context/HrDataContext';
import { DataPage } from './pages/DataPage';
import { DriversPage } from './pages/DriversPage';
import { ExplorePage } from './pages/ExplorePage';
import { HomePage } from './pages/HomePage';
import { StoryActionsPage } from './pages/StoryActionsPage';
import { TalentAtRiskPage } from './pages/TalentAtRiskPage';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/drivers" element={<DriversPage />} />
        <Route path="/talent-at-risk" element={<TalentAtRiskPage />} />
        <Route path="/story" element={<StoryActionsPage />} />
        <Route path="/data" element={<DataPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <HrDataProvider>
      <HashRouter>
        <div className="min-h-screen flex flex-col bg-[#f3f7fa] text-[#0b1e2d] dark:bg-[#0b1e2d] dark:text-slate-100 transition-colors duration-200">
          <Navbar />
          <main className="flex-1 w-full">
            <AnimatedRoutes />
          </main>
        </div>
      </HashRouter>
    </HrDataProvider>
  );
}
