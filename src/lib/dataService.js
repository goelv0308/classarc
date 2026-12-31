import { DEFAULT_BOARDS, formatPublicName } from '../data/constants';
import {
  SEED_ANNOUNCEMENTS,
  SEED_ATTEMPTS,
  SEED_STUDENTS,
  STARTER_QUESTIONS
} from '../data/questionBank';
import { getSupabase, isSupabaseConfigured } from './supabase';

const STORE_KEY = 'classarc_demo_store_v1';

function createInitialStore() {
  return {
    profiles: SEED_STUDENTS.map((s) => ({ ...s })),
    credentials: {
      'vivaan@classarc.app': 'demo-admin',
      'ananya@example.com': 'demo-student'
    },
    questions: STARTER_QUESTIONS.map((q) => ({ ...q, active: true })),
    attempts: SEED_ATTEMPTS.map((a) => ({ ...a })),
    boards: DEFAULT_BOARDS.map((b, i) => ({ ...b, sortOrder: i + 1 })),
    announcements: SEED_ANNOUNCEMENTS.map((a) => ({ ...a })),
    reports: [
      {
        id: 'rep-1',
        questionId: 'q-910-phy-2',
        questionPreview: 'Which lens always forms a virtual, erect, and diminished image...',
        reportedByName: 'Ananya Sharma',
        reason: 'Could we add a quick ray diagram tip in the explanation?',
        status: 'open',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
      }
    ],
    sessionUserId: null
  };
}

export function loadLocalStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = createInitialStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return {
      ...createInitialStore(),
      ...parsed
    };
  } catch {
    return createInitialStore();
  }
}

export function saveLocalStore(store) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
}

export function resetLocalStore() {
  const fresh = createInitialStore();
  saveLocalStore(fresh);
  return fresh;
}

// ---------- Profile Mappers ----------
export function mapDbProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email || '',
    fullName: row.full_name || 'Student',
    avatar: row.avatar || '🦉',
    avatarColor: row.avatar_color || 'teal',
    grade: Number(row.grade) || 8,
    board: row.board || 'CBSE',
    school: row.school || '',
    bio: row.bio || '',
    role: row.role || 'student',
    isSuspended: Boolean(row.is_suspended),
    showOnLeaderboard: row.show_on_leaderboard !== false,
    useInitialsPublicly: Boolean(row.use_initials_publicly),
    xp: Number(row.xp) || 0,
    quizzesTaken: Number(row.quizzes_taken) || 0,
    questionsAnswered: Number(row.questions_answered) || 0,
    questionsCorrect: Number(row.questions_correct) || 0,
    streak: Number(row.streak) || 0,
    dailyGoal: Number(row.daily_goal) || 10,
    lastQuizDate: row.last_quiz_date || null,
    themePref: row.theme_pref || 'system'
  };
}

function mapDbQuestion(row) {
  return {
    id: row.id,
    gradeMin: Number(row.grade_min),
    gradeMax: Number(row.grade_max),
    board: row.board || 'ALL',
    subject: row.subject,
    difficulty: row.difficulty || 'medium',
    prompt: row.prompt,
    options: Array.isArray(row.options) ? row.options : [],
    correctIndex: Number(row.correct_index) || 0,
    explanation: row.explanation || '',
    active: row.active !== false
  };
}

function mapDbAttempt(row) {
  return {
    id: row.id,
    userId: row.user_id,
    grade: Number(row.grade),
    board: row.board,
    subject: row.subject,
    difficulty: row.difficulty || 'mixed',
    totalQuestions: Number(row.total_questions),
    correctAnswers: Number(row.correct_answers),
    xpEarned: Number(row.xp_earned),
    durationSeconds: Number(row.duration_seconds) || 0,
    isDailyChallenge: Boolean(row.is_daily_challenge),
    createdAt: row.created_at
  };
}

// ---------- Data Service ----------
export const dataService = {
  async fetchBoards() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('boards')
        .select('*')
        .order('sort_order', { ascending: true });
      if (!error && data?.length) {
        return data.map((b) => ({
          code: b.code,
          name: b.name,
          shortName: b.short_name,
          region: b.region,
          active: b.active !== false
        }));
      }
    }
    return loadLocalStore().boards;
  },

  async toggleBoard(code, active) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase().from('boards').update({ active }).eq('code', code);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.boards = store.boards.map((b) => (b.code === code ? { ...b, active } : b));
    saveLocalStore(store);
  },

  async fetchQuestions() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('questions')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data?.length) {
        return data.map(mapDbQuestion);
      }
      // Fallback gracefully to starter questions if DB table is still empty
      if (!error && data?.length === 0) {
        return STARTER_QUESTIONS.map((q) => ({ ...q, active: true }));
      }
    }
    return loadLocalStore().questions;
  },

  async addQuestion(question) {
    if (isSupabaseConfigured()) {
      const payload = {
        grade_min: question.gradeMin,
        grade_max: question.gradeMax,
        board: question.board,
        subject: question.subject,
        difficulty: question.difficulty,
        prompt: question.prompt,
        options: question.options,
        correct_index: question.correctIndex,
        explanation: question.explanation,
        active: question.active !== false
      };
      const { data, error } = await getSupabase().from('questions').insert(payload).select().single();
      if (error) throw error;
      return mapDbQuestion(data);
    }
    const store = loadLocalStore();
    const newQ = { ...question, id: `q-${Date.now()}`, active: true };
    store.questions = [newQ, ...store.questions];
    saveLocalStore(store);
    return newQ;
  },

  async updateQuestion(id, updates) {
    if (isSupabaseConfigured()) {
      const payload = {
        grade_min: updates.gradeMin,
        grade_max: updates.gradeMax,
        board: updates.board,
        subject: updates.subject,
        difficulty: updates.difficulty,
        prompt: updates.prompt,
        options: updates.options,
        correct_index: updates.correctIndex,
        explanation: updates.explanation,
        active: updates.active
      };
      const { data, error } = await getSupabase()
        .from('questions')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return mapDbQuestion(data);
    }
    const store = loadLocalStore();
    let updated = null;
    store.questions = store.questions.map((q) => {
      if (q.id === id) {
        updated = { ...q, ...updates };
        return updated;
      }
      return q;
    });
    saveLocalStore(store);
    return updated;
  },

  async deleteQuestion(id) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase().from('questions').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.questions = store.questions.filter((q) => q.id !== id);
    saveLocalStore(store);
  },

  async bulkSeedStarterQuestions() {
    if (!isSupabaseConfigured()) {
      throw new Error('Connect Supabase first to sync starter questions to your cloud database.');
    }
    const payload = STARTER_QUESTIONS.map((q) => ({
      grade_min: q.gradeMin,
      grade_max: q.gradeMax,
      board: q.board,
      subject: q.subject,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options,
      correct_index: q.correctIndex,
      explanation: q.explanation,
      active: true
    }));
    const { data, error } = await getSupabase().from('questions').insert(payload).select();
    if (error) throw error;
    return (data || []).map(mapDbQuestion);
  },

  async fetchLeaderboard() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('public_leaderboard')
        .select('*')
        .order('xp', { ascending: false })
        .limit(100);
      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          displayName: row.display_name || 'Student',
          avatar: row.avatar || '🦉',
          avatarColor: row.avatar_color || 'teal',
          grade: Number(row.grade) || 8,
          board: row.board || 'CBSE',
          xp: Number(row.xp) || 0,
          quizzesTaken: Number(row.quizzes_taken) || 0,
          questionsAnswered: Number(row.questions_answered) || 0,
          questionsCorrect: Number(row.questions_correct) || 0,
          streak: Number(row.streak) || 0,
          updatedAt: row.updated_at
        }));
      }
    }
    const store = loadLocalStore();
    return store.profiles
      .filter((p) => p.showOnLeaderboard !== false && !p.isSuspended)
      .sort((a, b) => b.xp - a.xp)
      .map((p) => ({
        id: p.id,
        displayName: formatPublicName(p.fullName, p.useInitialsPublicly),
        avatar: p.avatar,
        avatarColor: p.avatarColor,
        grade: p.grade,
        board: p.board,
        xp: p.xp,
        quizzesTaken: p.quizzesTaken,
        questionsAnswered: p.questionsAnswered,
        questionsCorrect: p.questionsCorrect,
        streak: p.streak,
        updatedAt: p.lastQuizDate || new Date().toISOString()
      }));
  },

  async fetchUserAttempts(userId) {
    if (!userId) return [];
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('quiz_attempts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (!error && data) {
        return data.map(mapDbAttempt);
      }
    }
    return loadLocalStore()
      .attempts.filter((a) => a.userId === userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async fetchAllAttempts() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('quiz_attempts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (!error && data) return data.map(mapDbAttempt);
    }
    return loadLocalStore().attempts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async submitQuizAttempt(userId, attempt) {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase().rpc('submit_quiz_attempt', {
        p_grade: attempt.grade,
        p_board: attempt.board,
        p_subject: attempt.subject,
        p_difficulty: attempt.difficulty,
        p_total_questions: attempt.totalQuestions,
        p_correct_answers: attempt.correctAnswers,
        p_xp_earned: attempt.xpEarned,
        p_duration_seconds: attempt.durationSeconds,
        p_is_daily_challenge: Boolean(attempt.isDailyChallenge)
      });
      if (error) throw error;
      const { data: prof } = await getSupabase().from('profiles').select('*').eq('id', userId).single();
      return { attempt: mapDbAttempt(data), profile: mapDbProfile(prof) };
    }

    const store = loadLocalStore();
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const record = {
      id: `att-${Date.now()}`,
      userId,
      ...attempt,
      createdAt: new Date().toISOString()
    };
    store.attempts = [record, ...store.attempts];

    let updatedProfile = null;
    store.profiles = store.profiles.map((p) => {
      if (p.id !== userId) return p;
      let nextStreak = p.streak || 0;
      if (!p.lastQuizDate) nextStreak = 1;
      else if (p.lastQuizDate === today) nextStreak = Math.max(1, nextStreak);
      else if (p.lastQuizDate === yesterday) nextStreak += 1;
      else nextStreak = 1;

      updatedProfile = {
        ...p,
        xp: (p.xp || 0) + attempt.xpEarned,
        quizzesTaken: (p.quizzesTaken || 0) + 1,
        questionsAnswered: (p.questionsAnswered || 0) + attempt.totalQuestions,
        questionsCorrect: (p.questionsCorrect || 0) + attempt.correctAnswers,
        streak: nextStreak,
        lastQuizDate: today
      };
      return updatedProfile;
    });
    saveLocalStore(store);
    return { attempt: record, profile: updatedProfile };
  },

  async fetchAnnouncements() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        return data.map((a) => ({
          id: a.id,
          title: a.title,
          body: a.body,
          level: a.level || 'info',
          active: a.active !== false,
          createdAt: a.created_at
        }));
      }
    }
    return loadLocalStore().announcements;
  },

  async addAnnouncement(ann) {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('announcements')
        .insert({ title: ann.title, body: ann.body, level: ann.level, active: true })
        .select()
        .single();
      if (error) throw error;
      return {
        id: data.id,
        title: data.title,
        body: data.body,
        level: data.level,
        active: data.active,
        createdAt: data.created_at
      };
    }
    const store = loadLocalStore();
    const record = {
      id: `ann-${Date.now()}`,
      title: ann.title,
      body: ann.body,
      level: ann.level || 'info',
      active: true,
      createdAt: new Date().toISOString()
    };
    store.announcements = [record, ...store.announcements];
    saveLocalStore(store);
    return record;
  },

  async toggleAnnouncement(id, active) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase().from('announcements').update({ active }).eq('id', id);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.announcements = store.announcements.map((a) => (a.id === id ? { ...a, active } : a));
    saveLocalStore(store);
  },

  async deleteAnnouncement(id) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase().from('announcements').delete().eq('id', id);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.announcements = store.announcements.filter((a) => a.id !== id);
    saveLocalStore(store);
  },

  async fetchReports() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('question_reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) {
        return data.map((r) => ({
          id: r.id,
          questionId: r.question_id,
          questionPreview: r.question_preview,
          reportedByName: 'Student',
          reason: r.reason,
          status: r.status,
          createdAt: r.created_at
        }));
      }
    }
    return loadLocalStore().reports;
  },

  async submitReport({ questionId, questionPreview, reason, userId, userName }) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase().from('question_reports').insert({
        question_id: String(questionId),
        question_preview: (questionPreview || '').slice(0, 120),
        reported_by: userId,
        reason: reason.trim()
      });
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.reports = [
      {
        id: `rep-${Date.now()}`,
        questionId,
        questionPreview: (questionPreview || '').slice(0, 120),
        reportedByName: userName || 'Student',
        reason: reason.trim(),
        status: 'open',
        createdAt: new Date().toISOString()
      },
      ...store.reports
    ];
    saveLocalStore(store);
  },

  async updateReportStatus(id, status) {
    if (isSupabaseConfigured()) {
      const { error } = await getSupabase()
        .from('question_reports')
        .update({ status })
        .eq('id', id);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.reports = store.reports.map((r) => (r.id === id ? { ...r, status } : r));
    saveLocalStore(store);
  },

  async fetchAllProfiles() {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabase()
        .from('profiles')
        .select('*')
        .order('xp', { ascending: false });
      if (!error && data) return data.map(mapDbProfile);
    }
    return loadLocalStore().profiles.sort((a, b) => b.xp - a.xp);
  },

  async updateUserAdminFlags(userId, flags) {
    if (isSupabaseConfigured()) {
      const payload = {};
      if (flags.role !== undefined) payload.role = flags.role;
      if (flags.isSuspended !== undefined) payload.is_suspended = flags.isSuspended;
      const { error } = await getSupabase().from('profiles').update(payload).eq('id', userId);
      if (error) throw error;
      return;
    }
    const store = loadLocalStore();
    store.profiles = store.profiles.map((p) => (p.id === userId ? { ...p, ...flags } : p));
    saveLocalStore(store);
  }
};
