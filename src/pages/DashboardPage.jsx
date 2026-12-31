import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Flame,
  Megaphone,
  Sparkles,
  Target,
  Trophy,
  Zap
} from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  SUBJECT_COLORS,
  getAccuracy,
  getLevelInfo,
  getRecommendedSubjectsForGrade
} from '../data/constants';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';

const BADGE_ICONS = {
  Compass,
  Flame,
  CheckCircle2,
  Award,
  Target,
  Sparkles
};

export function DashboardPage({ onNavigate, onLaunchQuiz }) {
  const { user, attempts, announcements, questions, leaderboard } = useAuth();
  if (!user) return null;

  const accuracy = getAccuracy(user.questionsCorrect, user.questionsAnswered);
  const levelInfo = getLevelInfo(user.xp);
  const recommendedSubjects = getRecommendedSubjectsForGrade(user.grade);
  const activeAnnouncements = announcements.filter((a) => a.active !== false).slice(0, 2);

  // Compute today's questions answered for Daily Goal
  const todayStr = new Date().toISOString().slice(0, 10);
  const answeredToday = attempts
    .filter((a) => a.createdAt && a.createdAt.slice(0, 10) === todayStr)
    .reduce((sum, a) => sum + (a.totalQuestions || 0), 0);
  const goalPct = Math.min(100, Math.round((answeredToday / (user.dailyGoal || 10)) * 100));

  // Subject breakdown from user attempts
  const subjectMap = {};
  for (const a of attempts) {
    if (!subjectMap[a.subject]) subjectMap[a.subject] = { total: 0, correct: 0 };
    subjectMap[a.subject].total += a.totalQuestions;
    subjectMap[a.subject].correct += a.correctAnswers;
  }
  const subjectStats = Object.entries(subjectMap)
    .map(([subject, data]) => ({
      subject,
      total: data.total,
      correct: data.correct,
      accuracy: getAccuracy(data.correct, data.total)
    }))
    .sort((a, b) => b.total - a.total);

  // User rank on global leaderboard
  const rankIndex = leaderboard.findIndex((row) => row.id === user.id);
  const myRank = rankIndex >= 0 ? `#${rankIndex + 1}` : '—';

  const countQuestionsForSubject = (subject) =>
    questions.filter(
      (q) =>
        q.active !== false &&
        q.subject === subject &&
        user.grade >= q.gradeMin &&
        user.grade <= q.gradeMax
    ).length;

  const earnedBadges = BADGE_DEFINITIONS.filter((b) => b.check(user));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Hi {user.fullName.split(' ')[0]}, ready to practice?</h1>
          <p className="page-subtitle">
            Class {user.grade} · {user.board} Board · Level {levelInfo.level} · Rank {myRank}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            id="dash-daily-challenge-btn"
            className="btn btn-soft"
            onClick={() => onLaunchQuiz({ isDailyChallenge: true, subject: 'ALL', count: 5 })}
          >
            <Zap size={16} /> Daily Challenge
          </button>
          <button
            type="button"
            id="dash-start-quiz-btn"
            className="btn btn-primary"
            onClick={() => onNavigate('quizzes')}
          >
            Start a Quiz <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {activeAnnouncements.map((ann) => (
        <div key={ann.id} className={`announcement-bar ${ann.level || 'info'}`}>
          <Megaphone size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ display: 'block', fontSize: 14, marginBottom: 2 }}>{ann.title}</strong>
            <span style={{ fontSize: 13.5, opacity: 0.92 }}>{ann.body}</span>
          </div>
        </div>
      ))}

      <div className="stats-grid">
        <StatCard
          label="Quizzes Completed"
          value={user.quizzesTaken}
          hint={`${user.streak} day active streak`}
          icon={BookOpenCheck}
          tone="teal"
        />
        <StatCard
          label="Questions Answered"
          value={user.questionsAnswered}
          hint={`${answeredToday} answered today`}
          icon={Target}
          tone="info"
        />
        <StatCard
          label="Answered Correctly"
          value={user.questionsCorrect}
          hint={`${accuracy}% overall accuracy`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Total XP & Rank"
          value={`${user.xp} XP`}
          hint={`Global rank: ${myRank}`}
          icon={Trophy}
          tone="amber"
        />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 18 }}>Subject Accuracy</h2>
            <span className="badge badge-neutral">All Time</span>
          </div>

          {subjectStats.length === 0 ? (
            <div className="empty-state" style={{ padding: '28px 10px' }}>
              <p style={{ marginBottom: 12 }}>Complete your first quiz to see subject-by-subject accuracy bars.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('quizzes')}>
                Take First Quiz
              </button>
            </div>
          ) : (
            <div>
              {subjectStats.map((s) => (
                <div className="chart-row" key={s.subject}>
                  <span style={{ fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.subject}
                  </span>
                  <div className="chart-bar-bg">
                    <div
                      className="chart-bar-fill"
                      style={{
                        width: `${s.accuracy}%`,
                        background: SUBJECT_COLORS[s.subject] || 'var(--primary)'
                      }}
                    />
                  </div>
                  <span className="mono" style={{ textAlign: 'right', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {s.accuracy}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: 17 }}>Daily Goal</h2>
              <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary-text)' }}>
                {answeredToday} / {user.dailyGoal || 10} Qs
              </span>
            </div>
            <div className="progress-track" style={{ marginBottom: 8 }}>
              <div className="progress-fill" style={{ width: `${goalPct}%` }} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {goalPct >= 100
                ? 'Daily goal reached! Awesome consistency.'
                : `${Math.max(0, (user.dailyGoal || 10) - answeredToday)} more questions to hit today’s target.`}
            </p>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <h2 style={{ fontSize: 17 }}>Level {levelInfo.level} Progress</h2>
              <span className="mono" style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {levelInfo.xpIntoLevel} / {levelInfo.xpNeeded} XP
              </span>
            </div>
            <div className="progress-track" style={{ marginBottom: 8 }}>
              <div
                className="progress-fill"
                style={{ width: `${levelInfo.progress}%`, background: 'var(--amber-bright)' }}
              />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {earnedBadges.length} of {BADGE_DEFINITIONS.length} badges unlocked
            </p>
          </div>
        </div>
      </div>

      <section className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ fontSize: 18 }}>Quick Practice for Class {user.grade}</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              Jump straight into a 5-question quiz tailored to {user.board}
            </p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('quizzes')}>
            Custom Quiz <ArrowRight size={15} />
          </button>
        </div>

        <div className="subject-grid">
          {recommendedSubjects.map((subj) => {
            const count = countQuestionsForSubject(subj);
            return (
              <button
                key={subj}
                type="button"
                className="subject-tile"
                onClick={() => onLaunchQuiz({ subject: subj, count: 5, grade: user.grade, board: user.board })}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: SUBJECT_COLORS[subj] || 'var(--primary)'
                  }}
                />
                <span className="subject-tile-name">{subj}</span>
                <span className="subject-tile-meta">
                  {count > 0 ? `${count} question${count === 1 ? '' : 's'} available` : 'Mixed grade practice'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="dashboard-grid">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h2 style={{ fontSize: 18 }}>Recent Attempts</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('profile')}>
              Full History
            </button>
          </div>

          {attempts.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px 8px' }}>
              No quiz attempts yet. Start your first quiz above!
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>XP</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.slice(0, 5).map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong style={{ display: 'block' }}>{a.subject}</strong>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          Class {a.grade} · {a.board}{a.isDailyChallenge ? ' · Daily' : ''}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {a.correctAnswers}/{a.totalQuestions}
                      </td>
                      <td>
                        <span className="badge badge-teal mono">+{a.xpEarned}</span>
                      </td>
                      <td style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                        {new Date(a.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 14 }}>Badges</h2>
          <div className="badge-grid">
            {BADGE_DEFINITIONS.map((b) => {
              const Icon = BADGE_ICONS[b.icon] || Award;
              const unlocked = b.check(user);
              return (
                <div key={b.id} className={`badge-card ${unlocked ? 'earned' : ''}`}>
                  <span className="badge-icon-wrap">
                    <Icon size={17} />
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: 13 }}>{b.name}</strong>
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{b.description}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
