import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { Toaster } from '@/components/ui/sonner';
import DashboardLayout from '@/components/DashboardLayout';
import LoginPage from '@/pages/LoginPage';
import DashboardPage from '@/pages/DashboardPage';
import ClubsPage from '@/pages/ClubsPage';
import TeamsPage from '@/pages/TeamsPage';
import PlayersPage from '@/pages/PlayersPage';
import PaymentsPage from '@/pages/PaymentsPage';
import MatchesPage from '@/pages/MatchesPage';
import SettingsPage from '@/pages/SettingsPage';
import TransfersPage from '@/pages/TransfersPage';
import ContractsPage from '@/pages/ContractsPage';
import SchoolDashboardPage from '@/pages/school/SchoolDashboardPage';
import ProgramsPage from '@/pages/school/ProgramsPage';
import InscriptionsPage from '@/pages/school/InscriptionsPage';
import CompetitionsPage from '@/pages/matches/CompetitionsPage';
import MatchStatisticsPage from '@/pages/matches/MatchStatisticsPage';
import FieldsPage from '@/pages/settings/FieldsPage';
import SeasonsPage from '@/pages/settings/SeasonsPage';
import PricingPage from '@/pages/settings/PricingPage';
import '@/App.css';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route 
        path="/login" 
        element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />} 
      />
      
      <Route
        path="/"
        element={
          <PrivateRoute>
            <DashboardLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="clubs" element={<ClubsPage />} />
        <Route path="teams" element={<TeamsPage />} />
        <Route path="players" element={<PlayersPage />} />
        <Route path="transfers" element={<TransfersPage />} />
        <Route path="contracts" element={<ContractsPage />} />
        <Route path="school/dashboard" element={<SchoolDashboardPage />} />
        <Route path="school/programs" element={<ProgramsPage />} />
        <Route path="school/inscriptions" element={<InscriptionsPage />} />
        <Route path="school/payments" element={<PaymentsPage />} />
        <Route path="school/reports" element={<div className="text-center py-12"><h2 className="text-2xl font-bold">Rapports</h2><p className="text-muted-foreground mt-2">Page en construction</p></div>} />
        <Route path="matches" element={<MatchesPage />} />
        <Route path="matches/dashboard" element={<MatchStatisticsPage />} />
        <Route path="matches/calendar" element={<div className="text-center py-12"><h2 className="text-2xl font-bold">Calendrier</h2><p className="text-muted-foreground mt-2">Page en construction</p></div>} />
        <Route path="matches/competitions" element={<CompetitionsPage />} />
        <Route path="matches/statistics" element={<MatchStatisticsPage />} />
        <Route path="matches/create" element={<MatchesPage />} />
        <Route path="settings/*" element={<SettingsPage />} />
        <Route path="settings/fields" element={<SettingsPage><FieldsPage /></SettingsPage>} />
        <Route path="settings/seasons" element={<SettingsPage><SeasonsPage /></SettingsPage>} />
        <Route path="settings/pricing" element={<SettingsPage><PricingPage /></SettingsPage>} />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <AppRoutes />
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;
