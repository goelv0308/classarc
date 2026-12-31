import {
  BookOpenCheck,
  Flame,
  LayoutDashboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  UserCircle2,
  Wrench
} from 'lucide-react';
import { CREATOR_INFO, getAvatarColor } from '../data/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Logo } from './Logo';

export function Layout({ activePage, onNavigate, children }) {
  const { user, supabaseLive, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isAdmin = user?.role === 'admin';
  const avatarTone = getAvatarColor(user?.avatarColor);
  const navigate = (page) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    onNavigate(page);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'quizzes', label: 'Practice Quizzes', icon: BookOpenCheck },
    { id: 'leaderboard', label: 'Scoreboard', icon: Trophy },
    { id: 'profile', label: 'My Profile', icon: UserCircle2 },
    { id: 'about', label: 'About & Safety', icon: ShieldCheck }
  ];

  const pageLabels = {
    dashboard: 'Dashboard',
    quizzes: 'Practice Quizzes',
    leaderboard: 'Scoreboard',
    profile: 'My Profile',
    about: 'About & Safety',
    admin: 'Admin Studio'
  };

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-brand">
          <Logo size={32} />
        </div>

        <nav className="nav-list">
          <div className="nav-section-label">Learn</div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => navigate(item.id)}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {isAdmin && (
            <>
              <div className="nav-section-label">Owner</div>
              <button
                type="button"
                id="nav-admin"
                className={`nav-item ${activePage === 'admin' ? 'active' : ''}`}
                onClick={() => navigate('admin')}
              >
                <Wrench size={18} strokeWidth={2} />
                <span>Admin Studio</span>
              </button>
            </>
          )}

          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              id="nav-logout"
              className="nav-item"
              onClick={signOut}
              style={{ color: 'var(--text-muted)' }}
            >
              <LogOut size={17} />
              <span>Log Out</span>
            </button>
          </div>
        </nav>

        <button
          type="button"
          className="sidebar-creator"
          onClick={() => navigate('about')}
          id="sidebar-creator-card"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: 'var(--primary-text)', fontWeight: 700 }}>
            <Sparkles size={13} /> Creator
          </span>
          <strong>{CREATOR_INFO.name} · Age {CREATOR_INFO.age}</strong>
          <span>{CREATOR_INFO.role}</span>
        </button>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">{pageLabels[activePage] || 'ClassArc'}</span>
            {user && (
              <span className="badge badge-neutral" style={{ display: 'inline-flex' }}>
                Class {user.grade} · {user.board}
              </span>
            )}
          </div>

          <div className="topbar-right">
            {supabaseLive ? (
              <span className="badge badge-success" title="Connected to Supabase cloud">
                Supabase Live
              </span>
            ) : (
              <button
                type="button"
                className="badge badge-amber"
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={() => navigate(isAdmin ? 'admin' : 'about')}
                title="Running in local demo mode. Connect Supabase in Admin Studio."
              >
                Demo Mode
              </button>
            )}

            <span className="streak-chip" title="Daily practice streak">
              <Flame size={15} />
              <span className="mono">{user?.streak || 0}d</span>
            </span>

            <button
              type="button"
              id="theme-toggle-btn"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>

            <button
              type="button"
              id="topbar-profile-btn"
              onClick={() => navigate('profile')}
              className="avatar-chip"
              style={{
                border: '1px solid var(--border-strong)',
                background: avatarTone.soft,
                cursor: 'pointer'
              }}
              title={`${user?.fullName || 'Student'} — Open Profile`}
              aria-label="Open profile"
            >
              {user?.avatar || '🦉'}
            </button>
          </div>
        </header>

        <main className="content-container animate-in" key={activePage}>
          {children}
        </main>

        <footer className="app-footer">
          <span>
            <strong>ClassArc</strong> — Safe, ad-free learning for Classes 1–12 across all boards.
          </span>
          <button
            type="button"
            onClick={() => navigate('about')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 'inherit'
            }}
          >
            Made by <strong>{CREATOR_INFO.name}</strong> (Age {CREATOR_INFO.age}) · {CREATOR_INFO.role}
          </button>
        </footer>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={activePage === item.id ? 'active' : ''}
              onClick={() => navigate(item.id)}
            >
              <Icon size={19} />
              <span>{item.id === 'quizzes' ? 'Quizzes' : item.id === 'leaderboard' ? 'Ranks' : item.id === 'profile' ? 'Profile' : 'Home'}</span>
            </button>
          );
        })}
        {isAdmin && (
          <button
            type="button"
            className={activePage === 'admin' ? 'active' : ''}
            onClick={() => navigate('admin')}
          >
            <Wrench size={19} />
            <span>Admin</span>
          </button>
        )}
      </nav>
    </div>
  );
}
