import React from 'react';
import { RclmsProvider, useRclms } from './context/RclmsContext';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';
import { LeagueManagerDashboard } from './components/manager/LeagueManagerDashboard';
import { PublicWebsite } from './components/public/PublicWebsite';
import { LoginPage } from './components/auth/LoginPage';
import { ToastStack } from './components/shared/RclmsPrimitives';

const HargeisaScoreShell: React.FC = () => {
  const { experience, setExperience, authUser, toasts, dismissToast } = useRclms();

  const renderExperience = () => {
    if (experience === 'login') {
      return <LoginPage />;
    }
    if (experience === 'league_manager' && authUser?.role === 'league_manager') {
      return <LeagueManagerDashboard />;
    }
    if (experience === 'system_admin' && authUser?.role === 'system_admin') {
      return <SuperAdminDashboard />;
    }
    return <PublicWebsite onOpenLogin={() => setExperience('login')} />;
  };

  return (
    <div className="min-h-screen relative">
      {renderExperience()}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default function App() {
  return (
    <RclmsProvider>
      <HargeisaScoreShell />
    </RclmsProvider>
  );
}
