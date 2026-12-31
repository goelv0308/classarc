import { useMemo, useState } from 'react';
import { Award, Flame, ShieldCheck, Trophy } from 'lucide-react';
import { GRADES, getAccuracy, getAvatarColor } from '../data/constants';
import { useAuth } from '../context/AuthContext';

export function LeaderboardPage() {
  const { user, leaderboard, boards } = useAuth();
  const [scope, setScope] = useState('global'); // global | class | board
  const [gradeFilter, setGradeFilter] = useState(user?.grade || 9);
  const [boardFilter, setBoardFilter] = useState(user?.board || 'CBSE');
  const [sortBy, setSortBy] = useState('xp'); // xp | correct | accuracy

  const rows = useMemo(() => {
    let filtered = [...leaderboard];
    if (scope === 'class') filtered = filtered.filter((r) => r.grade === gradeFilter);
    if (scope === 'board') filtered = filtered.filter((r) => r.board === boardFilter);

    filtered.sort((a, b) => {
      if (sortBy === 'correct') return b.questionsCorrect - a.questionsCorrect;
      if (sortBy === 'accuracy') {
        return (
          getAccuracy(b.questionsCorrect, b.questionsAnswered) -
          getAccuracy(a.questionsCorrect, a.questionsAnswered)
        );
      }
      return b.xp - a.xp;
    });
    return filtered;
  }, [leaderboard, scope, gradeFilter, boardFilter, sortBy]);

  const topThree = rows.slice(0, 3);
  const myRankIdx = rows.findIndex((r) => r.id === user?.id);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Scoreboard</h1>
          <p className="page-subtitle">
            Celebrate consistent practice across Classes 1–12. Only safe public fields are shown.
          </p>
        </div>
        <span className="badge badge-success">
          <ShieldCheck size={14} /> Emails Never Exposed
        </span>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          className={`tab-btn ${scope === 'global' ? 'active' : ''}`}
          onClick={() => setScope('global')}
        >
          <Trophy size={15} /> Global
        </button>
        <button
          type="button"
          className={`tab-btn ${scope === 'class' ? 'active' : ''}`}
          onClick={() => setScope('class')}
        >
          By Class
        </button>
        <button
          type="button"
          className={`tab-btn ${scope === 'board' ? 'active' : ''}`}
          onClick={() => setScope('board')}
        >
          By Board
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 22, alignItems: 'flex-end' }}>
        {scope === 'class' && (
          <div className="field" style={{ minWidth: 160 }}>
            <label htmlFor="lb-grade">Class</label>
            <select
              id="lb-grade"
              className="select"
              value={gradeFilter}
              onChange={(e) => setGradeFilter(Number(e.target.value))}
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  Class {g}
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'board' && (
          <div className="field" style={{ minWidth: 200 }}>
            <label htmlFor="lb-board">Board</label>
            <select
              id="lb-board"
              className="select"
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
            >
              {boards.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.shortName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="field" style={{ minWidth: 200 }}>
          <label htmlFor="lb-sort">Rank By</label>
          <select id="lb-sort" className="select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="xp">Total XP</option>
            <option value="correct">Questions Answered Correctly</option>
            <option value="accuracy">Accuracy %</option>
          </select>
        </div>

        {myRankIdx >= 0 && (
          <span className="badge badge-teal" style={{ padding: '10px 14px', fontSize: 13 }}>
            Your current rank: <strong className="mono">#{myRankIdx + 1}</strong> of {rows.length}
          </span>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="card empty-state">
          No students found for this filter yet. Be the first to take a quiz and claim #1!
        </div>
      ) : (
        <>
          {topThree.length >= 2 && (
            <div className="podium-grid">
              {[topThree[1], topThree[0], topThree[2]].filter(Boolean).map((entry) => {
                const actualRank = rows.findIndex((r) => r.id === entry.id) + 1;
                const tone = getAvatarColor(entry.avatarColor);
                const acc = getAccuracy(entry.questionsCorrect, entry.questionsAnswered);
                return (
                  <div key={entry.id} className={`podium-card rank-${actualRank}`}>
                    <span className={`badge ${actualRank === 1 ? 'badge-amber' : 'badge-neutral'} mono`}>
                      <Award size={13} /> #{actualRank}
                    </span>
                    <div className="avatar-chip avatar-md" style={{ background: tone.soft }}>
                      {entry.avatar}
                    </div>
                    <strong style={{ fontSize: 16 }}>
                      {entry.displayName} {entry.id === user?.id ? '(You)' : ''}
                    </strong>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      Class {entry.grade} · {entry.board}
                    </span>
                    <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary-text)', marginTop: 4 }}>
                      {entry.xp} XP
                    </div>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {entry.questionsCorrect} right · {acc}% acc
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Student</th>
                    <th>Class &amp; Board</th>
                    <th>Quizzes</th>
                    <th>Correct Qs</th>
                    <th>Accuracy</th>
                    <th>Streak</th>
                    <th>XP</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((entry, idx) => {
                    const acc = getAccuracy(entry.questionsCorrect, entry.questionsAnswered);
                    const tone = getAvatarColor(entry.avatarColor);
                    const isMe = entry.id === user?.id;
                    return (
                      <tr key={entry.id} className={isMe ? 'row-me' : ''}>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          #{idx + 1}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span className="avatar-chip" style={{ background: tone.soft }}>
                              {entry.avatar}
                            </span>
                            <strong style={{ fontSize: 14 }}>
                              {entry.displayName} {isMe && <span className="badge badge-teal">You</span>}
                            </strong>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-neutral">
                            Class {entry.grade} · {entry.board}
                          </span>
                        </td>
                        <td className="mono">{entry.quizzesTaken}</td>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {entry.questionsCorrect}
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            /{entry.questionsAnswered}
                          </span>
                        </td>
                        <td className="mono">{acc}%</td>
                        <td>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--amber)', fontWeight: 600 }}>
                            <Flame size={14} /> {entry.streak}d
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 700, color: 'var(--primary-text)' }}>
                          {entry.xp}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
