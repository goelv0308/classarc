import { CheckCircle2, Database, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { APP_NAME, CREATOR_INFO } from '../data/constants';

export function CreatorPage({ onNavigate }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>About {APP_NAME} &amp; Student Safety</h1>
          <p className="page-subtitle">
            Created for learners from Class 1 to Class 12 across every major board.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: 28 }}>
        <div style={{ display: 'flex', gap: 22, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div
            className="avatar-chip avatar-lg"
            style={{ background: 'var(--primary-soft)', fontSize: 34 }}
          >
            🚀
          </div>
          <div style={{ flex: 1, minWidth: 260 }}>
            <span className="badge badge-teal" style={{ marginBottom: 10 }}>
              <Sparkles size={13} /> App Creator
            </span>
            <h2 style={{ fontSize: 28, marginBottom: 6 }}>
              {CREATOR_INFO.name} · Age {CREATOR_INFO.age}
            </h2>
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--primary-text)', marginBottom: 10 }}>
              {CREATOR_INFO.role} — {CREATOR_INFO.position}
            </p>
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
              {CREATOR_INFO.mission}
            </p>
            <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={() => onNavigate('quizzes')}>
                Start Practicing
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => onNavigate('leaderboard')}>
                View Scoreboard
              </button>
            </div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 20, marginBottom: 14 }}>How {APP_NAME} Keeps Students Safe</h2>
      <div className="feature-grid" style={{ marginTop: 0, marginBottom: 22 }}>
        {CREATOR_INFO.safetyPromises.map((item) => (
          <div className="card" key={item.title}>
            <ShieldCheck size={20} color="var(--success)" style={{ marginBottom: 10 }} />
            <h3 style={{ fontSize: 17, marginBottom: 6 }}>{item.title}</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{item.description}</p>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <h3 style={{ fontSize: 17, marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Database size={18} color="var(--primary)" /> Connected with Supabase
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--text-secondary)', fontSize: 14 }}>
            <li>Secure email &amp; password authentication managed by Supabase Auth.</li>
            <li>PostgreSQL database with Row Level Security (RLS) protecting every student row.</li>
            <li>Server-side quiz scoring RPC prevents leaderboard tampering or forged XP.</li>
            <li>Public scoreboard view strictly hides emails and private school details.</li>
          </ul>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 17, marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Lock size={18} color="var(--amber)" /> Safety Checklist for Families &amp; Schools
          </h3>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--text-secondary)', fontSize: 14 }}>
            <li style={{ display: 'flex', gap: 7, listStyle: 'none', marginLeft: -18 }}>
              <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>Optional initials-only display on the public scoreboard.</span>
            </li>
            <li style={{ display: 'flex', gap: 7, listStyle: 'none', marginLeft: -18 }}>
              <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>Students can hide themselves from the scoreboard completely in Profile settings.</span>
            </li>
            <li style={{ display: 'flex', gap: 7, listStyle: 'none', marginLeft: -18 }}>
              <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>No external ads, no direct messaging between strangers, and easy question flagging.</span>
            </li>
            <li style={{ display: 'flex', gap: 7, listStyle: 'none', marginLeft: -18 }}>
              <CheckCircle2 size={16} color="var(--success)" style={{ flexShrink: 0, marginTop: 3 }} />
              <span>Compatible across phones, tablets, Chromebooks, and desktops in Light or Dark mode.</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
