import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Layout } from './components/Layout';
import { Toast } from './components/Toast';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { QuizzesPage } from './pages/QuizzesPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { CreatorPage } from './pages/CreatorPage';
import { AdminPage } from './pages/AdminPage';

function ClassArcApp() {
  const { user, authReady, loginAsDemo } = useAuth();
  const [guestView, setGuestView] = useState('landing'); // landing | auth
  const [authMode, setAuthMode] = useState('signup');
  const [activePage, setActivePage] = useState('dashboard');
  const [quizPreset, setQuizPreset] = useState(null);

  if (!authReady) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-canvas)',
          color: 'var(--text-secondary)',
          fontWeight: 600
        }}
      >
        Loading ClassArc...
      </div>
    );
  }

  const handleOpenAuth = (mode = 'signup') => {
    setAuthMode(mode);
    setGuestView('auth');
  };

  const handleTryDemo = async (type) => {
    await loginAsDemo(type);
    setActivePage(type === 'admin' ? 'admin' : 'dashboard');
  };

  const handleLaunchQuiz = (preset) => {
    setQuizPreset(preset);
    setActivePage('quizzes');
  };

  if (!user) {
    return (
      <>
        {guestView === 'auth' ? (
          <AuthPage
            initialMode={authMode}
            onBack={() => setGuestView('landing')}
            onSuccess={(target = 'dashboard') => setActivePage(target)}
          />
        ) : (
          <LandingPage onOpenAuth={handleOpenAuth} onTryDemo={handleTryDemo} />
        )}
        <Toast />
      </>
    );
  }

  return (
    <>
      <Layout activePage={activePage} onNavigate={setActivePage}>
        {activePage === 'dashboard' && (
          <DashboardPage onNavigate={setActivePage} onLaunchQuiz={handleLaunchQuiz} />
        )}
        {activePage === 'quizzes' && (
          <QuizzesPage
            preset={quizPreset}
            onClearPreset={() => setQuizPreset(null)}
            onNavigate={setActivePage}
          />
        )}
        {activePage === 'leaderboard' && <LeaderboardPage />}
        {activePage === 'profile' && <ProfilePage />}
        {activePage === 'about' && <CreatorPage onNavigate={setActivePage} />}
        {activePage === 'admin' && <AdminPage />}
      </Layout>
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ClassArcApp />
      </AuthProvider>
    </ThemeProvider>
  );
}
