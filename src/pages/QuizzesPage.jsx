import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Trophy,
  XCircle,
  Zap
} from 'lucide-react';
import { GRADES, SUBJECTS, getAccuracy } from '../data/constants';
import { dataService } from '../lib/dataService';
import { useAuth } from '../context/AuthContext';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function QuizzesPage({ preset, onClearPreset, onNavigate }) {
  const { user, boards, questions, recordQuizAttempt, notify } = useAuth();

  // Setup filters
  const [grade, setGrade] = useState(user?.grade || 9);
  const [board, setBoard] = useState(user?.board || 'CBSE');
  const [subject, setSubject] = useState('ALL');
  const [difficulty, setDifficulty] = useState('mixed');
  const [count, setCount] = useState(5);
  const [timed, setTimed] = useState(true);

  // Active quiz state
  const [phase, setPhase] = useState('setup'); // setup | playing | results
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [isDaily, setIsDaily] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [earnedXp, setEarnedXp] = useState(0);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const timerRef = useRef(null);

  const activeBoards = useMemo(() => boards.filter((b) => b.active !== false), [boards]);

  const matchingQuestions = useMemo(() => {
    const active = questions.filter((q) => q.active !== false);
    // Exact grade + board + subject + difficulty
    let pool = active.filter((q) => {
      const gradeOk = grade >= q.gradeMin && grade <= q.gradeMax;
      const boardOk = board === 'ALL' || q.board === 'ALL' || q.board === board;
      const subjOk = subject === 'ALL' || q.subject === subject;
      const diffOk = difficulty === 'mixed' || q.difficulty === difficulty;
      return gradeOk && boardOk && subjOk && diffOk;
    });
    return pool;
  }, [questions, grade, board, subject, difficulty]);

  const startQuizWithConfig = (opts = {}) => {
    const useGrade = opts.grade ?? grade;
    const useBoard = opts.board ?? board;
    const useSubject = opts.subject ?? subject;
    const useDiff = opts.difficulty ?? difficulty;
    const useCount = opts.count ?? count;
    const dailyFlag = Boolean(opts.isDailyChallenge);

    const active = questions.filter((q) => q.active !== false);

    // Tiered matching so students always get a rich playable quiz even on niche board+class filters
    let exact = active.filter((q) => {
      const g = useGrade >= q.gradeMin && useGrade <= q.gradeMax;
      const b = useBoard === 'ALL' || q.board === 'ALL' || q.board === useBoard;
      const s = useSubject === 'ALL' || q.subject === useSubject;
      const d = useDiff === 'mixed' || q.difficulty === useDiff;
      return g && b && s && d;
    });

    let picked = shuffle(exact);

    if (picked.length < useCount) {
      const gradeBroad = shuffle(
        active.filter(
          (q) =>
            !picked.some((p) => p.id === q.id) &&
            useGrade >= q.gradeMin &&
            useGrade <= q.gradeMax &&
            (useSubject === 'ALL' || q.subject === useSubject)
        )
      );
      picked = [...picked, ...gradeBroad];
    }

    if (picked.length < useCount) {
      const nearestGrade = shuffle(
        active
          .filter((q) => !picked.some((p) => p.id === q.id))
          .sort((a, b) => {
            const distA = Math.min(Math.abs(useGrade - a.gradeMin), Math.abs(useGrade - a.gradeMax));
            const distB = Math.min(Math.abs(useGrade - b.gradeMin), Math.abs(useGrade - b.gradeMax));
            return distA - distB;
          })
      );
      picked = [...picked, ...nearestGrade];
    }

    const finalList = picked.slice(0, Math.min(useCount, active.length));
    if (finalList.length === 0) {
      notify('No questions available yet. Ask Admin to add questions.', 'error');
      return;
    }

    setGrade(useGrade);
    setBoard(useBoard);
    setSubject(useSubject);
    setIsDaily(dailyFlag);
    setQuizQuestions(finalList);
    setCurrentIdx(0);
    setSelected(null);
    setAnswers([]);
    setSecondsElapsed(0);
    setEarnedXp(0);
    setPhase('playing');
  };

  // Handle preset launch from Dashboard
  useEffect(() => {
    if (preset) {
      startQuizWithConfig(preset);
      onClearPreset?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  // Auto-scroll to top when changing quiz phases or moving to next question
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [phase, currentIdx]);

  // Quiz timer
  useEffect(() => {
    if (phase !== 'playing' || !timed) {
      clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [phase, timed]);

  const currentQuestion = quizQuestions[currentIdx];

  const handleSelectOption = (optIdx) => {
    if (selected !== null || !currentQuestion) return;
    setSelected(optIdx);
    const isCorrect = optIdx === currentQuestion.correctIndex;
    setAnswers((prev) => [
      ...prev,
      {
        question: currentQuestion,
        chosenIndex: optIdx,
        isCorrect
      }
    ]);
  };

  const handleNext = async () => {
    if (currentIdx + 1 < quizQuestions.length) {
      setCurrentIdx((i) => i + 1);
      setSelected(null);
      return;
    }

    // Complete quiz & persist score safely
    setSubmitting(true);
    clearInterval(timerRef.current);
    const correctCount = answers.filter((a) => a.isCorrect).length;
    const total = quizQuestions.length;
    const accuracyBonus = correctCount === total ? 25 : 0;
    const dailyBonus = isDaily ? 20 : 0;
    const xp = correctCount * 15 + accuracyBonus + dailyBonus + Math.max(5, total * 2);
    setEarnedXp(xp);

    try {
      await recordQuizAttempt({
        grade,
        board,
        subject: subject === 'ALL' ? (isDaily ? 'Daily Challenge' : 'Mixed Subjects') : subject,
        difficulty,
        totalQuestions: total,
        correctAnswers: correctCount,
        xpEarned: xp,
        durationSeconds: secondsElapsed,
        isDailyChallenge: isDaily
      });
      notify(`Quiz saved! You earned +${xp} XP`, 'success');
    } catch (err) {
      notify(err?.message || 'Could not save quiz score.', 'error');
    } finally {
      setSubmitting(false);
      setPhase('results');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportReason.trim() || !currentQuestion) return;
    try {
      await dataService.submitReport({
        questionId: currentQuestion.id,
        questionPreview: currentQuestion.prompt,
        reason: reportReason,
        userId: user?.id,
        userName: user?.fullName
      });
      notify('Thanks! Flagged for Admin review.', 'success');
      setReportReason('');
      setReportOpen(false);
    } catch (err) {
      notify(err?.message || 'Failed to submit report.', 'error');
    }
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // ===================== PHASE: SETUP =====================
  if (phase === 'setup') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>Practice Quizzes</h1>
            <p className="page-subtitle">
              Choose your class (1–12), board, subject, and difficulty — or launch today’s Daily Challenge.
            </p>
          </div>
          <button
            type="button"
            id="quiz-daily-btn"
            className="btn btn-soft"
            onClick={() => startQuizWithConfig({ isDailyChallenge: true, subject: 'ALL', count: 5 })}
          >
            <Zap size={16} /> Daily Challenge (+20 XP)
          </button>
        </div>

        <div className="card" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, marginBottom: 16 }}>Build Your Quiz</h2>

          <div className="filter-bar">
            <div className="field">
              <label htmlFor="quiz-grade">Class</label>
              <select
                id="quiz-grade"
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
              <label htmlFor="quiz-board">Board</label>
              <select
                id="quiz-board"
                className="select"
                value={board}
                onChange={(e) => setBoard(e.target.value)}
              >
                <option value="ALL">All Boards</option>
                {activeBoards.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="quiz-subject">Subject</label>
              <select
                id="quiz-subject"
                className="select"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                <option value="ALL">All Subjects (Mixed)</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="quiz-difficulty">Difficulty</label>
              <select
                id="quiz-difficulty"
                className="select"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                <option value="mixed">Mixed</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="quiz-count">Questions</label>
              <select
                id="quiz-count"
                className="select"
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
              >
                <option value={5}>5 Questions</option>
                <option value={8}>8 Questions</option>
                <option value={10}>10 Questions</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 14,
              paddingTop: 14,
              borderTop: '1px solid var(--border)'
            }}
          >
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 14,
                fontWeight: 500,
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={timed}
                onChange={(e) => setTimed(e.target.checked)}
              />
              Show quiz timer
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {matchingQuestions.length} exact matches (auto-fills from nearby grades if needed)
              </span>
              <button
                type="button"
                id="start-custom-quiz-btn"
                className="btn btn-primary btn-lg"
                onClick={() => startQuizWithConfig()}
              >
                <Play size={16} /> Start Quiz
              </button>
            </div>
          </div>
        </div>

        <h2 style={{ fontSize: 18, marginBottom: 12 }}>Popular Subject Tracks</h2>
        <div className="subject-grid">
          {['Mathematics', 'Science', 'English', 'Social Studies', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Economics', 'General Knowledge'].map(
            (subj) => (
              <button
                key={subj}
                type="button"
                className="subject-tile"
                onClick={() => startQuizWithConfig({ subject: subj, count: 5 })}
              >
                <span className="subject-tile-name">{subj}</span>
                <span className="subject-tile-meta">Class {grade} · 5 Questions</span>
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  // ===================== PHASE: PLAYING =====================
  if (phase === 'playing' && currentQuestion) {
    const progressPct = Math.round(((currentIdx + (selected !== null ? 1 : 0)) / quizQuestions.length) * 100);
    const letters = ['A', 'B', 'C', 'D'];

    return (
      <div className="quiz-player">
        <div className="quiz-progress-header">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setPhase('setup')}
          >
            <ArrowLeft size={16} /> Exit Quiz
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {timed && (
              <span className="badge badge-neutral mono">
                <Clock size={13} /> {formatTime(secondsElapsed)}
              </span>
            )}
            <span className="badge badge-teal mono">
              Q{currentIdx + 1} / {quizQuestions.length}
            </span>
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 20 }}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="card animate-in" key={currentQuestion.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <span className="badge badge-info">{currentQuestion.subject}</span>
              <span className="badge badge-neutral">
                Class {currentQuestion.gradeMin}–{currentQuestion.gradeMax}
              </span>
              <span className="badge badge-neutral">
                {currentQuestion.board === 'ALL' ? 'All Boards' : currentQuestion.board}
              </span>
              <span
                className={`badge ${
                  currentQuestion.difficulty === 'hard'
                    ? 'badge-danger'
                    : currentQuestion.difficulty === 'easy'
                    ? 'badge-success'
                    : 'badge-amber'
                }`}
              >
                {currentQuestion.difficulty}
              </span>
            </div>

            <button
              type="button"
              id="report-question-btn"
              className="btn btn-ghost btn-sm"
              onClick={() => setReportOpen(true)}
              title="Report an error or unclear question to Admin"
            >
              <Flag size={14} /> Report
            </button>
          </div>

          <h2 className="quiz-prompt">{currentQuestion.prompt}</h2>

          <div className="quiz-options">
            {currentQuestion.options.map((opt, idx) => {
              let cls = 'quiz-option';
              if (selected !== null) {
                if (idx === currentQuestion.correctIndex) cls += ' correct';
                else if (idx === selected) cls += ' wrong';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  id={`quiz-option-${idx}`}
                  className={cls}
                  disabled={selected !== null}
                  onClick={() => handleSelectOption(idx)}
                >
                  <span className="quiz-option-letter">{letters[idx]}</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                  {selected !== null && idx === currentQuestion.correctIndex && <CheckCircle2 size={18} />}
                  {selected !== null && idx === selected && idx !== currentQuestion.correctIndex && (
                    <XCircle size={18} />
                  )}
                </button>
              );
            })}
          </div>

          {selected !== null && (
            <div className="explanation-box">
              <strong style={{ display: 'block', marginBottom: 4 }}>
                {selected === currentQuestion.correctIndex ? 'Correct!' : 'Not quite — here’s why:'}
              </strong>
              <span>{currentQuestion.explanation || 'Review the highlighted option above.'}</span>
            </div>
          )}

          {selected !== null && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
              <button
                type="button"
                id="quiz-next-btn"
                className="btn btn-primary btn-lg"
                disabled={submitting}
                onClick={handleNext}
              >
                {submitting
                  ? 'Saving score...'
                  : currentIdx + 1 < quizQuestions.length
                  ? 'Next Question'
                  : 'Finish & See Score'}
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>

        {reportOpen && (
          <div className="modal-backdrop" onClick={() => setReportOpen(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <h3 style={{ fontSize: 20, marginBottom: 6 }}>Report a Question</h3>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 16 }}>
                Help keep ClassArc accurate and safe! Tell Vivaan &amp; the Admin team what needs fixing.
              </p>
              <form onSubmit={handleReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label htmlFor="report-reason">What looks wrong or unclear?</label>
                  <textarea
                    id="report-reason"
                    className="textarea"
                    placeholder="e.g. Typo in option B, wrong answer key, or unclear explanation..."
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    required
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setReportOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Submit Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===================== PHASE: RESULTS =====================
  const correctTotal = answers.filter((a) => a.isCorrect).length;
  const pct = getAccuracy(correctTotal, quizQuestions.length);

  return (
    <div className="quiz-player">
      <div className="card animate-in">
        <div className="results-hero">
          <div className="results-score-circle">
            <span style={{ fontSize: 30, fontWeight: 800 }}>{pct}%</span>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Accuracy</span>
          </div>
          <h1 style={{ fontSize: 28, marginBottom: 8 }}>
            {pct >= 80 ? 'Brilliant work!' : pct >= 50 ? 'Nice effort!' : 'Great practice run!'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
            You answered <strong>{correctTotal} out of {quizQuestions.length}</strong> questions correctly
            {timed ? ` in ${formatTime(secondsElapsed)}` : ''} and earned{' '}
            <strong style={{ color: 'var(--primary-text)' }}>+{earnedXp} XP</strong>.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => startQuizWithConfig({ grade, board, subject, count })}
            >
              <RotateCcw size={16} /> Practice Again
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('leaderboard')}>
              <Trophy size={16} /> View Scoreboard
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setPhase('setup')}>
              New Filters
            </button>
          </div>
        </div>

        <div className="divider" />

        <h3 style={{ fontSize: 17, marginBottom: 14 }}>Answer Review</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {answers.map((item, i) => (
            <div
              key={item.question.id}
              style={{
                padding: 14,
                borderRadius: 'var(--radius-md)',
                background: item.isCorrect ? 'var(--success-soft)' : 'var(--danger-soft)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                <strong style={{ fontSize: 14 }}>
                  {i + 1}. {item.question.prompt}
                </strong>
                <span className={`badge ${item.isCorrect ? 'badge-success' : 'badge-danger'}`}>
                  {item.isCorrect ? 'Correct' : 'Wrong'}
                </span>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                Your answer: <strong>{item.question.options[item.chosenIndex]}</strong>
                {!item.isCorrect && (
                  <>
                    {' '}
                    · Correct: <strong>{item.question.options[item.question.correctIndex]}</strong>
                  </>
                )}
              </div>
              {item.question.explanation && (
                <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {item.question.explanation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
