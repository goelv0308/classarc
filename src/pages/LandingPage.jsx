import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy
} from 'lucide-react';
import { APP_NAME, CREATOR_INFO, DEFAULT_BOARDS } from '../data/constants';
import { useTheme } from '../context/ThemeContext';
import { Logo } from '../components/Logo';

export function LandingPage({ onOpenAuth, onTryDemo }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Logo size={34} />
        <div className="landing-nav-actions">
          <button
            type="button"
            id="landing-theme-toggle"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
          <button
            type="button"
            id="landing-login-btn"
            className="btn btn-ghost"
            onClick={() => onOpenAuth('login')}
          >
            Log In
          </button>
          <button
            type="button"
            id="landing-signup-btn"
            className="btn btn-primary"
            onClick={() => onOpenAuth('signup')}
          >
            Sign Up Free
          </button>
        </div>
      </header>

      <section className="landing-hero">
        <div>
          <h1>One safe quiz app for Classes 1 to 12.</h1>
          <p className="landing-lead">
            Practice daily quizzes tailored to your class and board — from CBSE, ICSE, and ISC to
            IB, IGCSE, NIOS, and State Boards. Track questions answered correctly, climb fair
            scoreboards, and learn without ads or distractions.
          </p>

          <div className="landing-cta-row">
            <button
              type="button"
              id="hero-get-started-btn"
              className="btn btn-primary btn-lg"
              onClick={() => onOpenAuth('signup')}
            >
              Create Student Account <ArrowRight size={17} />
            </button>
            <button
              type="button"
              id="hero-demo-student-btn"
              className="btn btn-secondary btn-lg"
              onClick={() => onTryDemo('student')}
            >
              Explore Demo
            </button>
          </div>

          <div className="landing-meta-row">
            <span className="landing-meta-item">
              <ShieldCheck size={16} color="var(--success)" /> Safe &amp; Ad-Free
            </span>
            <span className="landing-meta-item">
              <Database size={16} color="var(--primary)" /> Powered by Supabase
            </span>
            <span className="landing-meta-item">
              <Sparkles size={16} color="var(--amber)" /> By {CREATOR_INFO.name}, Age {CREATOR_INFO.age}
            </span>
          </div>
        </div>

        <div className="hero-preview-card" aria-label="Sample quiz preview">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="badge badge-teal">Class 9 · CBSE · Physics</span>
            <span className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              Q3 of 5
            </span>
          </div>

          <div className="preview-question">
            According to Ohm’s Law, if V = 12 V and R = 4 Ω, what is the electric current I?
          </div>

          <div className="preview-options">
            <div className="preview-option">0.33 A</div>
            <div className="preview-option correct">
              <span>3 A</span>
              <CheckCircle2 size={16} />
            </div>
            <div className="preview-option">8 A</div>
            <div className="preview-option">48 A</div>
          </div>

          <div className="preview-stats">
            <div>
              <div className="preview-stat-val">91%</div>
              <div className="preview-stat-lbl">Accuracy</div>
            </div>
            <div>
              <div className="preview-stat-val">109</div>
              <div className="preview-stat-lbl">Answered Right</div>
            </div>
            <div>
              <div className="preview-stat-val">9 days</div>
              <div className="preview-stat-lbl">Streak</div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section">
        <h2 className="landing-section-title">Built for every board, every grade</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
          Switch your class (1–12) or board anytime from your profile without losing progress.
        </p>
        <div className="boards-strip">
          {DEFAULT_BOARDS.map((b) => (
            <span key={b.code} className="badge badge-neutral" style={{ padding: '7px 13px', fontSize: 13 }}>
              {b.shortName}
            </span>
          ))}
        </div>

        <div className="feature-grid">
          <div className="card">
            <BookOpen size={22} color="var(--primary)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Smart Quiz Engine</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Pick class, board, subject, difficulty, and timer. Every question includes a clear
              step-by-step explanation and a one-tap report flag.
            </p>
          </div>

          <div className="card">
            <BarChart3 size={22} color="var(--primary)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Personal Dashboard</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Track quizzes completed, total questions answered correctly, subject accuracy charts,
              daily goals, streaks, and achievement badges.
            </p>
          </div>

          <div className="card">
            <Trophy size={22} color="var(--amber)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Fair Scoreboards</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Compete globally or filter by your Class or Board. Privacy-first views never expose
              student emails or contact details.
            </p>
          </div>

          <div className="card">
            <Layers size={22} color="var(--primary)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Admin Studio</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Full owner console for managing questions, reviewing student reports, posting
              announcements, toggling boards, and monitoring analytics.
            </p>
          </div>

          <div className="card">
            <ShieldCheck size={22} color="var(--success)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Child-Safe by Design</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              No ads, no third-party tracking, no risky uploads or unmoderated DMs — locked down
              with Supabase Row Level Security.
            </p>
          </div>

          <div className="card">
            <Sun size={22} color="var(--amber)" style={{ marginBottom: 12 }} />
            <h3 style={{ fontSize: 18, marginBottom: 6 }}>Light &amp; Dark Themes</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Calm, readable typography tuned for comfortable morning revision or late-evening
              exam prep on phones, tablets, and laptops.
            </p>
          </div>
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0 }}>
        <div className="creator-spotlight">
          <div style={{ maxWidth: 640 }}>
            <span className="badge badge-teal" style={{ marginBottom: 12 }}>
              Creator &amp; Safety
            </span>
            <h2 style={{ fontSize: 26, marginBottom: 8 }}>
              Made by {CREATOR_INFO.name}, Age {CREATOR_INFO.age}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, marginBottom: 6 }}>
              <strong>{CREATOR_INFO.role}</strong> · {CREATOR_INFO.position}
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14.5 }}>
              {CREATOR_INFO.mission}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              id="hero-demo-admin-btn"
              className="btn btn-secondary"
              onClick={() => onTryDemo('admin')}
            >
              Preview Admin Studio
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => onOpenAuth('signup')}
            >
              Join {APP_NAME} Free
            </button>
          </div>
        </div>
      </section>

      <footer className="app-footer" style={{ maxWidth: 1180, width: '100%', margin: '0 auto' }}>
        <span>© {new Date().getFullYear()} {APP_NAME} · Safe Learning for Classes 1–12</span>
        <span>
          Created by <strong>{CREATOR_INFO.name}</strong> · Age {CREATOR_INFO.age} · {CREATOR_INFO.role}
        </span>
      </footer>
    </div>
  );
}
