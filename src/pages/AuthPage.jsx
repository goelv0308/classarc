import { useState } from 'react';
import { ArrowLeft, Moon, ShieldCheck, Sun } from 'lucide-react';
import { AVATARS, CREATOR_INFO, GRADES } from '../data/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Logo } from '../components/Logo';

export function AuthPage({ initialMode = 'signup', onBack, onSuccess }) {
  const { signIn, signUp, loginAsDemo, boards, supabaseLive } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState(9);
  const [board, setBoard] = useState('CBSE');
  const [school, setSchool] = useState('');
  const [avatar, setAvatar] = useState('🦉');

  const activeBoards = boards.filter((b) => b.active !== false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signIn({ email, password });
        onSuccess();
      } else {
        const res = await signUp({
          fullName,
          email,
          password,
          grade,
          board,
          avatar,
          avatarColor: 'teal',
          school
        });
        if (res.needsEmailConfirm) {
          setInfo('Check your inbox to verify your email address, then log in here.');
          setMode('login');
        } else {
          onSuccess();
        }
      }
    } catch (err) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async (roleType) => {
    setBusy(true);
    setError('');
    try {
      await loginAsDemo(roleType);
      onSuccess(roleType === 'admin' ? 'admin' : 'dashboard');
    } catch (err) {
      setError(err?.message || 'Could not start demo mode.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div>
          <Logo size={36} />
          <div style={{ marginTop: 48 }}>
            <h2>Learn smarter across Classes 1 to 12.</h2>
            <p>
              Join students from CBSE, ICSE, ISC, IB, IGCSE, NIOS, and State Boards practicing
              safely every day on ClassArc.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, opacity: 0.92 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={17} /> Zero ads, safe leaderboards, RLS-protected accounts
          </div>
          <div>
            Made by <strong>{CREATOR_INFO.name}</strong> · Age {CREATOR_INFO.age} · {CREATOR_INFO.role}
          </div>
        </div>
      </aside>

      <div className="auth-panel">
        <div
          style={{
            width: '100%',
            maxWidth: 480,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16
          }}
        >
          <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Back to Home
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle light or dark theme"
          >
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
          </button>
        </div>

        <div className="auth-card animate-in">
          <div className="segmented" role="tablist">
            <button
              type="button"
              role="tab"
              id="auth-tab-signup"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'active' : ''}
              onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
            >
              Sign Up
            </button>
            <button
              type="button"
              role="tab"
              id="auth-tab-login"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); setInfo(''); }}
            >
              Log In
            </button>
          </div>

          <h1 style={{ fontSize: 24, marginBottom: 4 }}>
            {mode === 'signup' ? 'Create your student account' : 'Welcome back'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13.5, marginBottom: 20 }}>
            {supabaseLive
              ? 'Secured by Supabase Authentication.'
              : 'Demo mode: stored safely in this browser until Supabase is connected.'}
          </p>

          {error && (
            <div
              role="alert"
              style={{
                padding: '10px 13px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--danger-soft)',
                color: 'var(--danger)',
                fontSize: 13.5,
                fontWeight: 500,
                marginBottom: 14
              }}
            >
              {error}
            </div>
          )}

          {info && (
            <div
              style={{
                padding: '10px 13px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--success-soft)',
                color: 'var(--success)',
                fontSize: 13.5,
                fontWeight: 500,
                marginBottom: 14
              }}
            >
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="auth-fullname">Full Name</label>
                <input
                  id="auth-fullname"
                  className="input"
                  placeholder="e.g. Rohan Verma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="input"
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {mode === 'signup' && (
              <>
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="auth-grade">Class</label>
                    <select
                      id="auth-grade"
                      className="select"
                      value={grade}
                      onChange={(e) => setGrade(Number(e.target.value))}
                    >
                      {GRADES.map((g) => (
                        <option key={g} value={g}>
                          Class {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="auth-board">Board</label>
                    <select
                      id="auth-board"
                      className="select"
                      value={board}
                      onChange={(e) => setBoard(e.target.value)}
                    >
                      {activeBoards.map((b) => (
                        <option key={b.code} value={b.code}>
                          {b.shortName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="auth-school">School (Optional)</label>
                  <input
                    id="auth-school"
                    className="input"
                    placeholder="Optional — never shown on public scoreboard"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Choose a Safe Avatar</label>
                  <div className="avatar-picker">
                    {AVATARS.slice(0, 8).map((av) => (
                      <button
                        key={av}
                        type="button"
                        className={`avatar-option ${avatar === av ? 'selected' : ''}`}
                        onClick={() => setAvatar(av)}
                        aria-label={`Select avatar ${av}`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              id="auth-submit-btn"
              className="btn btn-primary btn-lg"
              disabled={busy}
              style={{ marginTop: 4 }}
            >
              {busy ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Log In'}
            </button>
          </form>

          {!supabaseLive && (
            <>
              <div className="divider" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textAlign: 'center' }}>
                  Quick Preview (Demo Mode)
                </span>
                <div className="form-grid-2">
                  <button
                    type="button"
                    id="demo-login-student"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleDemo('student')}
                    disabled={busy}
                  >
                    Try as Student
                  </button>
                  <button
                    type="button"
                    id="demo-login-admin"
                    className="btn btn-soft btn-sm"
                    onClick={() => handleDemo('admin')}
                    disabled={busy}
                  >
                    Owner Admin Studio
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
