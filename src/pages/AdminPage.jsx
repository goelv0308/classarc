import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookPlus,
  CheckCircle2,
  Database,
  Download,
  Flag,
  Layers,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
  Users
} from 'lucide-react';
import { CREATOR_INFO, GRADES, SUBJECTS, getAccuracy } from '../data/constants';
import { dataService, resetLocalStore } from '../lib/dataService';
import {
  clearSupabaseConfig,
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection
} from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { StatCard } from '../components/StatCard';

const EMPTY_QUESTION = {
  gradeMin: 6,
  gradeMax: 8,
  board: 'ALL',
  subject: 'Mathematics',
  difficulty: 'medium',
  prompt: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
  active: true
};

export function AdminPage() {
  const { user, boards, questions, announcements, supabaseLive, refreshSharedData, refreshSupabaseStatus, notify } = useAuth();
  const [tab, setTab] = useState('overview'); // overview | questions | users | announcements | reports | boards | supabase

  const [profiles, setProfiles] = useState([]);
  const [allAttempts, setAllAttempts] = useState([]);
  const [reports, setReports] = useState([]);
  const [qSearch, setQSearch] = useState('');
  const [qSubjectFilter, setQSubjectFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');

  // Question modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formQ, setFormQ] = useState(EMPTY_QUESTION);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annLevel, setAnnLevel] = useState('info');

  // Supabase setup form
  const existingCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(existingCfg.url || '');
  const [sbKey, setSbKey] = useState(existingCfg.anonKey || '');
  const [sbStatus, setSbStatus] = useState(null);
  const [sbTesting, setSbTesting] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const [p, att, rep] = await Promise.all([
        dataService.fetchAllProfiles(),
        dataService.fetchAllAttempts(),
        dataService.fetchReports()
      ]);
      setProfiles(p);
      setAllAttempts(att);
      setReports(rep);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user, loadAdminData]);

  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSearch =
        !qSearch.trim() ||
        q.prompt.toLowerCase().includes(qSearch.toLowerCase()) ||
        q.board.toLowerCase().includes(qSearch.toLowerCase());
      const matchSubj = qSubjectFilter === 'ALL' || q.subject === qSubjectFilter;
      return matchSearch && matchSubj;
    });
  }, [questions, qSearch, qSubjectFilter]);

  const filteredUsers = useMemo(() => {
    return profiles.filter(
      (p) =>
        !userSearch.trim() ||
        p.fullName.toLowerCase().includes(userSearch.toLowerCase()) ||
        p.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        p.board.toLowerCase().includes(userSearch.toLowerCase())
    );
  }, [profiles, userSearch]);

  if (user?.role !== 'admin') {
    return (
      <div className="card empty-state" style={{ padding: '60px 24px' }}>
        <ShieldAlert size={36} color="var(--danger)" style={{ marginBottom: 12 }} />
        <h2 style={{ fontSize: 22, marginBottom: 8 }}>Admin Access Required</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 460, margin: '0 auto' }}>
          The Admin Studio is restricted strictly to authorized ClassArc administrators via Supabase
          Row Level Security.
        </p>
      </div>
    );
  }

  // Analytics computed
  const totalQuizzes = profiles.reduce((s, p) => s + (p.quizzesTaken || 0), 0);
  const totalAnswered = profiles.reduce((s, p) => s + (p.questionsAnswered || 0), 0);
  const totalCorrect = profiles.reduce((s, p) => s + (p.questionsCorrect || 0), 0);
  const avgAccuracy = getAccuracy(totalCorrect, totalAnswered);
  const openReportsCount = reports.filter((r) => r.status === 'open').length;

  const boardCounts = {};
  for (const p of profiles) boardCounts[p.board] = (boardCounts[p.board] || 0) + 1;
  const boardChart = Object.entries(boardCounts).sort((a, b) => b[1] - a[1]);

  const tierCounts = { 'Classes 1–2': 0, 'Classes 3–5': 0, 'Classes 6–8': 0, 'Classes 9–10': 0, 'Classes 11–12': 0 };
  for (const q of questions) {
    if (q.gradeMin <= 2) tierCounts['Classes 1–2']++;
    else if (q.gradeMin <= 5) tierCounts['Classes 3–5']++;
    else if (q.gradeMin <= 8) tierCounts['Classes 6–8']++;
    else if (q.gradeMin <= 10) tierCounts['Classes 9–10']++;
    else tierCounts['Classes 11–12']++;
  }

  // Question CRUD
  const openAddQuestion = () => {
    setEditingId(null);
    setFormQ({ ...EMPTY_QUESTION, options: ['', '', '', ''] });
    setModalOpen(true);
  };

  const openEditQuestion = (q) => {
    setEditingId(q.id);
    setFormQ({ ...q, options: [...q.options] });
    setModalOpen(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (formQ.prompt.trim().length < 5) {
      notify('Question prompt must be at least 5 characters.', 'error');
      return;
    }
    if (formQ.options.some((o) => !o.trim())) {
      notify('Please fill all 4 answer options.', 'error');
      return;
    }
    try {
      const payload = {
        ...formQ,
        gradeMin: Number(formQ.gradeMin),
        gradeMax: Math.max(Number(formQ.gradeMin), Number(formQ.gradeMax)),
        correctIndex: Number(formQ.correctIndex),
        prompt: formQ.prompt.trim(),
        options: formQ.options.map((o) => o.trim()),
        explanation: formQ.explanation.trim()
      };
      if (editingId) {
        await dataService.updateQuestion(editingId, payload);
        notify('Question updated.', 'success');
      } else {
        await dataService.addQuestion(payload);
        notify('New question added to bank!', 'success');
      }
      setModalOpen(false);
      await refreshSharedData(user.id);
    } catch (err) {
      notify(err?.message || 'Failed to save question.', 'error');
    }
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await dataService.deleteQuestion(id);
      notify('Question deleted.', 'info');
      await refreshSharedData(user.id);
    } catch (err) {
      notify(err?.message || 'Delete failed.', 'error');
    }
  };

  const handleExportQuestions = () => {
    const blob = new Blob([JSON.stringify(questions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'classarc-question-bank.json';
    a.click();
    URL.revokeObjectURL(url);
    notify('Question bank exported!', 'success');
  };

  const handleImportQuestions = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error('JSON must be an array of question objects.');
      let imported = 0;
      for (const item of parsed.slice(0, 100)) {
        if (item.prompt && Array.isArray(item.options) && item.options.length === 4) {
          await dataService.addQuestion({
            gradeMin: Number(item.gradeMin) || 1,
            gradeMax: Number(item.gradeMax) || 12,
            board: item.board || 'ALL',
            subject: item.subject || 'General Knowledge',
            difficulty: item.difficulty || 'medium',
            prompt: String(item.prompt),
            options: item.options.map(String),
            correctIndex: Number(item.correctIndex) || 0,
            explanation: item.explanation || '',
            active: true
          });
          imported++;
        }
      }
      await refreshSharedData(user.id);
      notify(`Imported ${imported} question(s)!`, 'success');
    } catch (err) {
      notify(err?.message || 'Invalid JSON file.', 'error');
    }
    e.target.value = '';
  };

  const handleSeedStarterToSupabase = async () => {
    try {
      const inserted = await dataService.bulkSeedStarterQuestions();
      await refreshSharedData(user.id);
      notify(`Uploaded ${inserted.length} starter questions to Supabase!`, 'success');
    } catch (err) {
      notify(err?.message || 'Could not seed starter questions.', 'error');
    }
  };

  const handleToggleRole = async (profile) => {
    const nextRole = profile.role === 'admin' ? 'student' : 'admin';
    try {
      await dataService.updateUserAdminFlags(profile.id, { role: nextRole });
      await loadAdminData();
      notify(`${profile.fullName} is now ${nextRole}.`, 'success');
    } catch (err) {
      notify(err?.message || 'Could not update role.', 'error');
    }
  };

  const handleToggleSuspend = async (profile) => {
    if (profile.id === user.id) {
      notify('You cannot suspend your own owner account.', 'error');
      return;
    }
    try {
      await dataService.updateUserAdminFlags(profile.id, { isSuspended: !profile.isSuspended });
      await loadAdminData();
      notify(profile.isSuspended ? 'Account restored.' : 'Account suspended.', 'info');
    } catch (err) {
      notify(err?.message || 'Action failed.', 'error');
    }
  };

  const handleAddAnnouncement = async (e) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    try {
      await dataService.addAnnouncement({ title: annTitle.trim(), body: annBody.trim(), level: annLevel });
      setAnnTitle('');
      setAnnBody('');
      await refreshSharedData(user.id);
      notify('Announcement posted to student dashboards!', 'success');
    } catch (err) {
      notify(err?.message || 'Failed to post announcement.', 'error');
    }
  };

  const handleReportStatus = async (id, status) => {
    try {
      await dataService.updateReportStatus(id, status);
      await loadAdminData();
      notify(`Report marked ${status}.`, 'success');
    } catch (err) {
      notify(err?.message || 'Failed to update report.', 'error');
    }
  };

  const handleToggleBoard = async (code, active) => {
    try {
      await dataService.toggleBoard(code, active);
      await refreshSharedData(user.id);
      notify(`${code} ${active ? 'enabled' : 'hidden'}.`, 'info');
    } catch (err) {
      notify(err?.message || 'Could not update board.', 'error');
    }
  };

  const handleSaveSupabase = async (e) => {
    e.preventDefault();
    setSbTesting(true);
    try {
      saveSupabaseConfig(sbUrl, sbKey);
      const res = await testSupabaseConnection();
      setSbStatus(res);
      refreshSupabaseStatus();
      if (res.ok) notify('Connected to Supabase!', 'success');
      else notify('Saved config — check schema status below.', 'info');
    } catch (err) {
      setSbStatus({ ok: false, message: err?.message });
      notify(err?.message || 'Invalid Supabase config.', 'error');
    } finally {
      setSbTesting(false);
    }
  };

  const handleTestSupabase = async () => {
    setSbTesting(true);
    const res = await testSupabaseConnection();
    setSbStatus(res);
    setSbTesting(false);
  };

  const handleDisconnectSupabase = () => {
    clearSupabaseConfig();
    setSbUrl('');
    setSbKey('');
    setSbStatus({ ok: false, message: 'Disconnected. Running in local Demo Mode.' });
    refreshSupabaseStatus();
    notify('Switched back to Demo Mode.', 'info');
  };

  const handleResetDemo = async () => {
    resetLocalStore();
    await loadAdminData();
    await refreshSharedData(user.id);
    notify('Demo data reset to starter state.', 'info');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Studio</h1>
          <p className="page-subtitle">
            Owner console for <strong>{CREATOR_INFO.name}</strong> (Age {CREATOR_INFO.age}) · {CREATOR_INFO.role}
          </p>
        </div>
        <span className={`badge ${supabaseLive ? 'badge-success' : 'badge-amber'}`}>
          {supabaseLive ? 'Supabase Cloud Active' : 'Demo Mode (Connect Supabase in Setup tab)'}
        </span>
      </div>

      <div className="tabs" role="tablist">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'questions', label: `Questions (${questions.length})`, icon: BookPlus },
          { id: 'users', label: `Students (${profiles.length})`, icon: Users },
          { id: 'reports', label: `Reports (${openReportsCount})`, icon: Flag },
          { id: 'announcements', label: 'Announcements', icon: Megaphone },
          { id: 'boards', label: 'Boards', icon: Layers },
          { id: 'supabase', label: 'Supabase Setup', icon: Database }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              id={`admin-tab-${t.id}`}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* ===================== OVERVIEW ===================== */}
      {tab === 'overview' && (
        <>
          <div className="stats-grid">
            <StatCard label="Registered Students" value={profiles.length} hint={`${boards.filter((b) => b.active !== false).length} active boards`} icon={Users} tone="teal" />
            <StatCard label="Question Bank" value={questions.length} hint="Covering Classes 1–12" icon={BookPlus} tone="info" />
            <StatCard label="Total Quizzes Taken" value={totalQuizzes} hint={`${allAttempts.length} logged attempts`} icon={CheckCircle2} tone="success" />
            <StatCard label="Avg Accuracy" value={`${avgAccuracy}%`} hint={`${openReportsCount} open report(s)`} icon={Flag} tone="amber" />
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Questions by Class Tier</h2>
              {Object.entries(tierCounts).map(([tier, cnt]) => (
                <div className="chart-row" key={tier}>
                  <span style={{ fontWeight: 600 }}>{tier}</span>
                  <div className="chart-bar-bg">
                    <div
                      className="chart-bar-fill"
                      style={{ width: `${questions.length ? Math.round((cnt / questions.length) * 100) : 0}%`, background: 'var(--primary)' }}
                    />
                  </div>
                  <span className="mono" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>{cnt} Qs</span>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Students by Board</h2>
              {boardChart.map(([b, cnt]) => (
                <div className="chart-row" key={b}>
                  <span style={{ fontWeight: 600 }}>{b}</span>
                  <div className="chart-bar-bg">
                    <div
                      className="chart-bar-fill"
                      style={{ width: `${profiles.length ? Math.round((cnt / profiles.length) * 100) : 0}%`, background: 'var(--amber-bright)' }}
                    />
                  </div>
                  <span className="mono" style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>{cnt}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ===================== QUESTIONS ===================== */}
      {tab === 'questions' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
              <input
                className="input"
                style={{ maxWidth: 260 }}
                placeholder="Search questions or boards..."
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
              />
              <select
                className="select"
                style={{ maxWidth: 190 }}
                value={qSubjectFilter}
                onChange={(e) => setQSubjectFilter(e.target.value)}
              >
                <option value="ALL">All Subjects</option>
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {supabaseLive && (
                <button type="button" className="btn btn-soft btn-sm" onClick={handleSeedStarterToSupabase}>
                  <Database size={14} /> Sync Starter Bank
                </button>
              )}
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportQuestions}>
                <Download size={14} /> Export JSON
              </button>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Import JSON
                <input type="file" accept=".json" hidden onChange={handleImportQuestions} />
              </label>
              <button type="button" id="admin-add-question-btn" className="btn btn-primary btn-sm" onClick={openAddQuestion}>
                <Plus size={15} /> Add Question
              </button>
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Class</th>
                  <th>Board</th>
                  <th>Subject</th>
                  <th>Difficulty</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuestions.map((q) => (
                  <tr key={q.id}>
                    <td style={{ maxWidth: 340 }}>
                      <strong style={{ display: 'block', fontSize: 13.5 }}>{q.prompt}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Answer: {q.options[q.correctIndex]}
                      </span>
                    </td>
                    <td className="mono">{q.gradeMin}–{q.gradeMax}</td>
                    <td><span className="badge badge-neutral">{q.board}</span></td>
                    <td>{q.subject}</td>
                    <td>
                      <span className={`badge ${q.difficulty === 'hard' ? 'badge-danger' : q.difficulty === 'easy' ? 'badge-success' : 'badge-amber'}`}>
                        {q.difficulty}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button type="button" className="icon-btn" style={{ width: 32, height: 32, marginRight: 6 }} onClick={() => openEditQuestion(q)} aria-label="Edit question">
                        <Pencil size={14} />
                      </button>
                      <button type="button" className="icon-btn" style={{ width: 32, height: 32, color: 'var(--danger)' }} onClick={() => handleDeleteQuestion(q.id)} aria-label="Delete question">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== STUDENTS ===================== */}
      {tab === 'users' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <input
              className="input"
              style={{ maxWidth: 300 }}
              placeholder="Search student name, email, or board..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <span className="badge badge-neutral">{filteredUsers.length} account(s)</span>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class &amp; Board</th>
                  <th>Quizzes</th>
                  <th>Correct / Answered</th>
                  <th>XP</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Manage</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong style={{ display: 'block' }}>{p.avatar} {p.fullName}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.email}</span>
                    </td>
                    <td>Class {p.grade} · {p.board}</td>
                    <td className="mono">{p.quizzesTaken}</td>
                    <td className="mono">
                      {p.questionsCorrect}/{p.questionsAnswered} ({getAccuracy(p.questionsCorrect, p.questionsAnswered)}%)
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>{p.xp}</td>
                    <td>
                      {p.isSuspended ? (
                        <span className="badge badge-danger">Suspended</span>
                      ) : p.role === 'admin' ? (
                        <span className="badge badge-teal">Admin</span>
                      ) : (
                        <span className="badge badge-success">Active</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ marginRight: 6 }}
                        onClick={() => handleToggleRole(p)}
                        disabled={p.id === user.id}
                      >
                        {p.role === 'admin' ? 'Make Student' : 'Make Admin'}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${p.isSuspended ? 'btn-soft' : 'btn-danger'}`}
                        onClick={() => handleToggleSuspend(p)}
                        disabled={p.id === user.id}
                      >
                        {p.isSuspended ? 'Restore' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ===================== REPORTS ===================== */}
      {tab === 'reports' && (
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 14 }}>Student-Reported Questions</h2>
          {reports.length === 0 ? (
            <div className="empty-state">No reports yet. Everything looks clean!</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {reports.map((r) => (
                <div
                  key={r.id}
                  style={{
                    padding: 16,
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-muted)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 16,
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                      <span className={`badge ${r.status === 'open' ? 'badge-amber' : r.status === 'resolved' ? 'badge-success' : 'badge-neutral'}`}>
                        {r.status}
                      </span>
                      <strong style={{ fontSize: 14 }}>{r.questionPreview || r.questionId}</strong>
                    </div>
                    <p style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{r.reason}</p>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Reported by {r.reportedByName} · {new Date(r.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  {r.status === 'open' && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReportStatus(r.id, 'resolved')}>
                        Resolve
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleReportStatus(r.id, 'dismissed')}>
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== ANNOUNCEMENTS ===================== */}
      {tab === 'announcements' && (
        <div className="dashboard-grid">
          <form className="card" onSubmit={handleAddAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 18 }}>Post Announcement</h2>
            <div className="field">
              <label htmlFor="ann-title">Title</label>
              <input id="ann-title" className="input" placeholder="e.g. New Class 10 Science Questions!" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="ann-body">Message</label>
              <textarea id="ann-body" className="textarea" placeholder="Write a helpful, student-safe update..." value={annBody} onChange={(e) => setAnnBody(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="ann-level">Style</label>
              <select id="ann-level" className="select" value={annLevel} onChange={(e) => setAnnLevel(e.target.value)}>
                <option value="info">Info (Blue)</option>
                <option value="success">Celebration (Green)</option>
                <option value="warning">Important (Amber)</option>
              </select>
            </div>
            <button type="submit" className="btn btn-primary">Publish Banner</button>
          </form>

          <div className="card">
            <h2 style={{ fontSize: 18, marginBottom: 14 }}>Active Banners</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {announcements.map((a) => (
                <div key={a.id} style={{ padding: 14, borderRadius: 'var(--radius-md)', background: 'var(--bg-muted)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{a.title}</strong>
                    <span className={`badge ${a.active ? 'badge-success' : 'badge-neutral'}`}>{a.active ? 'Live' : 'Paused'}</span>
                  </div>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 10 }}>{a.body}</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={async () => { await dataService.toggleAnnouncement(a.id, !a.active); refreshSharedData(user.id); }}>
                      {a.active ? 'Pause' : 'Show'}
                    </button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={async () => { await dataService.deleteAnnouncement(a.id); refreshSharedData(user.id); }}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================== BOARDS ===================== */}
      {tab === 'boards' && (
        <div className="card">
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Education Boards</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Toggle which boards appear in student sign-up, profiles, and quiz filters.
          </p>
          <div className="subject-grid">
            {boards.map((b) => (
              <div
                key={b.code}
                style={{
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{b.shortName}</strong>
                  <span className="badge badge-neutral">{b.region}</span>
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{b.name}</span>
                <button
                  type="button"
                  className={`btn btn-sm ${b.active !== false ? 'btn-soft' : 'btn-secondary'}`}
                  onClick={() => handleToggleBoard(b.code, b.active === false)}
                >
                  {b.active !== false ? 'Active (Click to Hide)' : 'Hidden (Click to Enable)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================== SUPABASE SETUP ===================== */}
      {tab === 'supabase' && (
        <div className="dashboard-grid">
          <form className="card" onSubmit={handleSaveSupabase} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 18 }}>Connect Your Supabase Project</h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Paste your public <strong>Project URL</strong> and <strong>anon key</strong> from Supabase
              Dashboard → Project Settings → API. Never paste your <code>service_role</code> key here!
            </p>
            <div className="field">
              <label htmlFor="sb-url">Supabase Project URL</label>
              <input
                id="sb-url"
                className="input mono"
                placeholder="https://xyzcompany.supabase.co"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="sb-key">Supabase Anon (Public) Key</label>
              <input
                id="sb-key"
                type="password"
                className="input mono"
                placeholder="eyJhbGciOiJIUzI1NiIs..."
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
                required
              />
            </div>

            {sbStatus && (
              <div
                style={{
                  padding: '10px 13px',
                  borderRadius: 'var(--radius-sm)',
                  background: sbStatus.ok ? 'var(--success-soft)' : 'var(--amber-soft)',
                  color: sbStatus.ok ? 'var(--success)' : 'var(--amber)',
                  fontSize: 13.5,
                  fontWeight: 500
                }}
              >
                {sbStatus.message}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={sbTesting}>
                <Database size={16} /> {sbTesting ? 'Testing...' : 'Save & Connect'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleTestSupabase} disabled={sbTesting}>
                <RefreshCw size={15} /> Test Connection
              </button>
              {supabaseLive && existingCfg.source === 'runtime' && (
                <button type="button" className="btn btn-danger" onClick={handleDisconnectSupabase}>
                  Disconnect
                </button>
              )}
            </div>
          </form>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 18 }}>Quick Go-Live Checklist</h2>
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14, color: 'var(--text-secondary)' }}>
              <li>Create a free project at <strong>supabase.com</strong>.</li>
              <li>Open <strong>SQL Editor</strong> and run <code>supabase/schema.sql</code> from this repository.</li>
              <li>Add your URL &amp; anon key here (or inside <code>.env</code> for production deploys).</li>
              <li>Sign up with your email and promote yourself to admin via SQL:<br /><code>update profiles set role = &apos;admin&apos; where email = &apos;you@email.com&apos;;</code></li>
              <li>Click <strong>Sync Starter Bank</strong> in the Questions tab to upload Class 1–12 questions.</li>
              <li>Deploy to <strong>Vercel</strong> or <strong>Netlify</strong> with HTTPS enabled!</li>
            </ol>

            {!supabaseLive && (
              <>
                <div className="divider" style={{ margin: '6px 0' }} />
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetDemo} style={{ alignSelf: 'flex-start' }}>
                  Reset Local Demo Data
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================== QUESTION MODAL ===================== */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 20, marginBottom: 14 }}>
              {editingId ? 'Edit Question' : 'Add New Question'}
            </h3>
            <form onSubmit={handleSaveQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-3">
                <div className="field">
                  <label>Min Class</label>
                  <select className="select" value={formQ.gradeMin} onChange={(e) => setFormQ({ ...formQ, gradeMin: Number(e.target.value) })}>
                    {GRADES.map((g) => <option key={g} value={g}>Class {g}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Max Class</label>
                  <select className="select" value={formQ.gradeMax} onChange={(e) => setFormQ({ ...formQ, gradeMax: Number(e.target.value) })}>
                    {GRADES.map((g) => <option key={g} value={g}>Class {g}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Difficulty</label>
                  <select className="select" value={formQ.difficulty} onChange={(e) => setFormQ({ ...formQ, difficulty: e.target.value })}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Subject</label>
                  <select className="select" value={formQ.subject} onChange={(e) => setFormQ({ ...formQ, subject: e.target.value })}>
                    {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Board</label>
                  <select className="select" value={formQ.board} onChange={(e) => setFormQ({ ...formQ, board: e.target.value })}>
                    <option value="ALL">All Boards</option>
                    {boards.map((b) => <option key={b.code} value={b.code}>{b.shortName}</option>)}
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Question Prompt</label>
                <textarea className="textarea" style={{ minHeight: 74 }} value={formQ.prompt} onChange={(e) => setFormQ({ ...formQ, prompt: e.target.value })} required />
              </div>

              <div className="form-grid-2">
                {formQ.options.map((opt, idx) => (
                  <div className="field" key={idx}>
                    <label>Option {['A', 'B', 'C', 'D'][idx]}</label>
                    <input
                      className="input"
                      value={opt}
                      onChange={(e) => {
                        const copy = [...formQ.options];
                        copy[idx] = e.target.value;
                        setFormQ({ ...formQ, options: copy });
                      }}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="field">
                <label>Correct Option</label>
                <select className="select" value={formQ.correctIndex} onChange={(e) => setFormQ({ ...formQ, correctIndex: Number(e.target.value) })}>
                  <option value={0}>Option A</option>
                  <option value={1}>Option B</option>
                  <option value={2}>Option C</option>
                  <option value={3}>Option D</option>
                </select>
              </div>

              <div className="field">
                <label>Explanation (shown after answering)</label>
                <textarea className="textarea" style={{ minHeight: 64 }} value={formQ.explanation} onChange={(e) => setFormQ({ ...formQ, explanation: e.target.value })} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Add Question'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
