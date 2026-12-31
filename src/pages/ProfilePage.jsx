import { useState } from 'react';
import { Download, LogOut, Moon, Save, ShieldCheck, Sun } from 'lucide-react';
import {
  AVATARS,
  AVATAR_COLORS,
  GRADES,
  getAccuracy,
  getAvatarColor,
  getLevelInfo
} from '../data/constants';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function ProfilePage() {
  const { user, boards, attempts, updateProfile, signOut, notify } = useAuth();
  const { theme, setTheme } = useTheme();
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [grade, setGrade] = useState(user?.grade || 9);
  const [board, setBoard] = useState(user?.board || 'CBSE');
  const [school, setSchool] = useState(user?.school || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [dailyGoal, setDailyGoal] = useState(user?.dailyGoal || 10);
  const [avatar, setAvatar] = useState(user?.avatar || '🦉');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || 'teal');
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(user?.showOnLeaderboard !== false);
  const [useInitialsPublicly, setUseInitialsPublicly] = useState(Boolean(user?.useInitialsPublicly));

  if (!user) return null;

  const accuracy = getAccuracy(user.questionsCorrect, user.questionsAnswered);
  const levelInfo = getLevelInfo(user.xp);
  const tone = getAvatarColor(avatarColor);

  const handleSave = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      notify('Name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        grade: Number(grade),
        board,
        school: school.trim(),
        bio: bio.trim(),
        dailyGoal: Number(dailyGoal),
        avatar,
        avatarColor,
        showOnLeaderboard,
        useInitialsPublicly
      });
    } catch (err) {
      notify(err?.message || 'Failed to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    const payload = {
      app: 'ClassArc',
      exportedAt: new Date().toISOString(),
      profile: {
        name: user.fullName,
        grade: user.grade,
        board: user.board,
        xp: user.xp,
        quizzesTaken: user.quizzesTaken,
        questionsAnswered: user.questionsAnswered,
        questionsCorrect: user.questionsCorrect,
        accuracyPercent: accuracy,
        streak: user.streak
      },
      attempts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classarc-progress-${user.fullName.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Progress report downloaded!', 'success');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="page-subtitle">Manage your class, board, safe display privacy, and appearance.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={16} /> Export Progress
          </button>
          <button type="button" className="btn btn-danger" onClick={signOut}>
            <LogOut size={16} /> Log Out
          </button>
        </div>
      </div>

      <div className="dashboard-grid" style={{ gridTemplateColumns: '1fr 1.6fr' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div
              className="avatar-chip avatar-lg"
              style={{ margin: '0 auto 14px', background: tone.soft }}
            >
              {avatar}
            </div>
            <h2 style={{ fontSize: 22 }}>{user.fullName}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 13.5, marginTop: 4 }}>
              Class {user.grade} · {user.board} Board
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <span className="badge badge-teal">Level {levelInfo.level}</span>
              <span className="badge badge-amber">{user.xp} XP</span>
              {user.role === 'admin' && <span className="badge badge-success">Owner Admin</span>}
            </div>

            <div className="divider" />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              <div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{user.quizzesTaken}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Quizzes</div>
              </div>
              <div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{user.questionsCorrect}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Correct Qs</div>
              </div>
              <div>
                <div className="mono" style={{ fontSize: 20, fontWeight: 700 }}>{accuracy}%</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Accuracy</div>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 12 }}>Theme Preference</h3>
            <div className="form-grid-2">
              <button
                type="button"
                className={`btn ${theme === 'light' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTheme('light')}
              >
                <Sun size={16} /> Light
              </button>
              <button
                type="button"
                className={`btn ${theme === 'dark' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTheme('dark')}
              >
                <Moon size={16} /> Dark
              </button>
            </div>
          </div>
        </div>

        <form className="card" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 19 }}>Edit Student Details</h2>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="prof-email">Email (Private)</label>
              <input id="prof-email" className="input" value={user.email} disabled />
            </div>
          </div>

          <div className="form-grid-3">
            <div className="field">
              <label htmlFor="prof-grade">Class</label>
              <select id="prof-grade" className="select" value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
                {GRADES.map((g) => (
                  <option key={g} value={g}>Class {g}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="prof-board">Board</label>
              <select id="prof-board" className="select" value={board} onChange={(e) => setBoard(e.target.value)}>
                {boards.filter((b) => b.active !== false).map((b) => (
                  <option key={b.code} value={b.code}>{b.shortName}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="prof-goal">Daily Goal (Qs)</label>
              <input
                id="prof-goal"
                type="number"
                min={5}
                max={100}
                className="input"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="prof-school">School (Optional — private)</label>
            <input
              id="prof-school"
              className="input"
              placeholder="Your school name"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="prof-bio">Short Study Goal / Bio</label>
            <textarea
              id="prof-bio"
              className="textarea"
              placeholder="e.g. Practicing Math and Science every day!"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              style={{ minHeight: 72 }}
            />
          </div>

          <div className="field">
            <label>Safe Avatar</label>
            <div className="avatar-picker">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  className={`avatar-option ${avatar === av ? 'selected' : ''}`}
                  onClick={() => setAvatar(av)}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <label>Avatar Backdrop</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`btn btn-sm ${avatarColor === c.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setAvatarColor(c.id)}
                >
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: c.bg }} />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divider" style={{ margin: '6px 0' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={16} color="var(--success)" /> Safety &amp; Privacy
            </strong>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showOnLeaderboard}
                onChange={(e) => setShowOnLeaderboard(e.target.checked)}
              />
              Show my score on the public scoreboard
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useInitialsPublicly}
                onChange={(e) => setUseInitialsPublicly(e.target.checked)}
              />
              Show my last name as an initial only (e.g. &ldquo;Rohan V.&rdquo;)
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="submit" id="prof-save-btn" className="btn btn-primary" disabled={saving}>
              <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <section className="card" style={{ marginTop: 22 }}>
        <h2 style={{ fontSize: 18, marginBottom: 14 }}>Complete Quiz History</h2>
        {attempts.length === 0 ? (
          <div className="empty-state">No quizzes completed yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Class &amp; Board</th>
                  <th>Difficulty</th>
                  <th>Score</th>
                  <th>Accuracy</th>
                  <th>XP</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {new Date(a.createdAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                    <td><strong>{a.subject}</strong></td>
                    <td>Class {a.grade} · {a.board}</td>
                    <td><span className="badge badge-neutral">{a.difficulty}</span></td>
                    <td className="mono" style={{ fontWeight: 600 }}>{a.correctAnswers}/{a.totalQuestions}</td>
                    <td className="mono">{getAccuracy(a.correctAnswers, a.totalQuestions)}%</td>
                    <td><span className="badge badge-teal mono">+{a.xpEarned}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
