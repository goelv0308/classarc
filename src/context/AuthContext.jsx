import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dataService, loadLocalStore, mapDbProfile, saveLocalStore } from '../lib/dataService';
import { getSupabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [supabaseLive, setSupabaseLive] = useState(() => isSupabaseConfigured());
  const [boards, setBoards] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshSharedData = useCallback(async (activeUserId) => {
    try {
      const [b, q, lb, ann] = await Promise.all([
        dataService.fetchBoards(),
        dataService.fetchQuestions(),
        dataService.fetchLeaderboard(),
        dataService.fetchAnnouncements()
      ]);
      setBoards(b);
      setQuestions(q);
      setLeaderboard(lb);
      setAnnouncements(ann);
      if (activeUserId) {
        const userAtt = await dataService.fetchUserAttempts(activeUserId);
        setAttempts(userAtt);
      } else {
        setAttempts([]);
      }
    } catch (err) {
      console.error('Failed to refresh ClassArc data:', err);
    }
  }, []);

  const refreshSupabaseStatus = useCallback(() => {
    setSupabaseLive(isSupabaseConfigured());
  }, []);

  // Bootstrap auth session
  useEffect(() => {
    let active = true;
    const live = isSupabaseConfigured();

    async function init() {
      if (live) {
        const sb = getSupabase();
        const { data } = await sb.auth.getSession();
        const sessionUser = data?.session?.user;
        if (sessionUser) {
          const { data: prof } = await sb
            .from('profiles')
            .select('*')
            .eq('id', sessionUser.id)
            .single();
          if (active && prof) {
            const mapped = mapDbProfile(prof);
            setUser(mapped);
            await refreshSharedData(mapped.id);
          } else {
            await refreshSharedData(null);
          }
        } else {
          await refreshSharedData(null);
        }

        const { data: listener } = sb.auth.onAuthStateChange(async (_event, session) => {
          if (!active) return;
          if (!session?.user) {
            setUser(null);
            setAttempts([]);
            return;
          }
          const { data: prof } = await sb
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
          if (prof) {
            const mapped = mapDbProfile(prof);
            setUser(mapped);
            await refreshSharedData(mapped.id);
          }
        });

        if (active) setAuthReady(true);
        return () => listener?.subscription?.unsubscribe();
      } else {
        const store = loadLocalStore();
        const existing = store.sessionUserId
          ? store.profiles.find((p) => p.id === store.sessionUserId) || null
          : null;
        if (active) {
          setUser(existing);
          await refreshSharedData(existing?.id || null);
          setAuthReady(true);
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [refreshSharedData]);

  // Sign Up
  const signUp = async ({ fullName, email, password, grade, board, avatar, avatarColor, school }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    if (!cleanName || cleanName.length < 2) throw new Error('Please enter your full name.');
    if (!cleanEmail.includes('@')) throw new Error('Please enter a valid email address.');
    if (!password || password.length < 6) throw new Error('Password must be at least 6 characters.');

    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            grade: Number(grade),
            board,
            avatar,
            avatar_color: avatarColor,
            school: school || ''
          }
        }
      });
      if (error) throw error;
      if (data?.session?.user) {
        const { data: prof } = await sb
          .from('profiles')
          .select('*')
          .eq('id', data.session.user.id)
          .single();
        if (prof) {
          const mapped = mapDbProfile(prof);
          setUser(mapped);
          await refreshSharedData(mapped.id);
        }
        notify(`Welcome to ClassArc, ${cleanName}!`, 'success');
        return { needsEmailConfirm: false };
      }
      notify('Account created! Check your email to confirm and log in.', 'success');
      return { needsEmailConfirm: true };
    }

    // Demo local mode
    const store = loadLocalStore();
    if (store.profiles.some((p) => p.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists in this browser.');
    }
    const newProfile = {
      id: `user-${Date.now()}`,
      email: cleanEmail,
      fullName: cleanName,
      avatar: avatar || '🦉',
      avatarColor: avatarColor || 'teal',
      grade: Number(grade),
      board: board || 'CBSE',
      school: school?.trim() || '',
      bio: '',
      role: 'student',
      isSuspended: false,
      showOnLeaderboard: true,
      useInitialsPublicly: false,
      xp: 0,
      quizzesTaken: 0,
      questionsAnswered: 0,
      questionsCorrect: 0,
      streak: 0,
      dailyGoal: 10,
      lastQuizDate: null,
      themePref: 'light'
    };
    store.profiles.push(newProfile);
    store.credentials = store.credentials || {};
    store.credentials[cleanEmail] = password;
    store.sessionUserId = newProfile.id;
    saveLocalStore(store);
    setUser(newProfile);
    await refreshSharedData(newProfile.id);
    notify(`Welcome to ClassArc, ${cleanName}!`, 'success');
    return { needsEmailConfirm: false };
  };

  // Sign In
  const signIn = async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data, error } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw error;
      const { data: prof } = await sb
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      const mapped = mapDbProfile(prof);
      if (mapped?.isSuspended) {
        await sb.auth.signOut();
        throw new Error('This account has been suspended by an administrator.');
      }
      setUser(mapped);
      await refreshSharedData(mapped.id);
      notify(`Welcome back, ${mapped.fullName.split(' ')[0]}!`, 'success');
      return mapped;
    }

    const store = loadLocalStore();
    const match = store.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
    if (!match) {
      throw new Error('No account found with that email. Try signing up or using Quick Demo.');
    }
    if (store.credentials?.[cleanEmail] && store.credentials[cleanEmail] !== password) {
      throw new Error('Incorrect password. Please try again.');
    }
    if (match.isSuspended) {
      throw new Error('This account is suspended by an administrator.');
    }
    store.sessionUserId = match.id;
    saveLocalStore(store);
    setUser(match);
    await refreshSharedData(match.id);
    notify(`Welcome back, ${match.fullName.split(' ')[0]}!`, 'success');
    return match;
  };

  // Demo quick login (only when Supabase is NOT live)
  const loginAsDemo = async (type = 'student') => {
    const store = loadLocalStore();
    const targetId = type === 'admin' ? 'demo-vivaan' : 'demo-ananya';
    const found = store.profiles.find((p) => p.id === targetId) || store.profiles[0];
    store.sessionUserId = found.id;
    saveLocalStore(store);
    setUser(found);
    await refreshSharedData(found.id);
    notify(
      type === 'admin'
        ? 'Signed in as Vivaan Goel (Demo Admin Studio).'
        : `Signed in as ${found.fullName} (Demo Student).`,
      'success'
    );
    return found;
  };

  // Log Out
  const signOut = async () => {
    if (isSupabaseConfigured()) {
      await getSupabase().auth.signOut();
    } else {
      const store = loadLocalStore();
      store.sessionUserId = null;
      saveLocalStore(store);
    }
    setUser(null);
    setAttempts([]);
    notify('You have been logged out safely.', 'info');
  };

  // Update Profile
  const updateProfile = async (updates) => {
    if (!user) return;
    if (isSupabaseConfigured()) {
      const payload = {
        full_name: updates.fullName,
        avatar: updates.avatar,
        avatar_color: updates.avatarColor,
        grade: Number(updates.grade),
        board: updates.board,
        school: updates.school,
        bio: updates.bio,
        daily_goal: Number(updates.dailyGoal),
        show_on_leaderboard: updates.showOnLeaderboard,
        use_initials_publicly: updates.useInitialsPublicly
      };
      const { data, error } = await getSupabase()
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw error;
      const mapped = mapDbProfile(data);
      setUser(mapped);
      await refreshSharedData(mapped.id);
      notify('Profile updated!', 'success');
      return mapped;
    }

    const store = loadLocalStore();
    let updated = null;
    store.profiles = store.profiles.map((p) => {
      if (p.id !== user.id) return p;
      updated = { ...p, ...updates, grade: Number(updates.grade ?? p.grade) };
      return updated;
    });
    saveLocalStore(store);
    setUser(updated);
    await refreshSharedData(updated.id);
    notify('Profile updated!', 'success');
    return updated;
  };

  // Complete a Quiz
  const recordQuizAttempt = async (attempt) => {
    if (!user) return null;
    const { attempt: savedAttempt, profile: updatedProfile } = await dataService.submitQuizAttempt(
      user.id,
      attempt
    );
    if (updatedProfile) setUser(updatedProfile);
    await refreshSharedData(user.id);
    return savedAttempt;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        supabaseLive,
        boards,
        questions,
        leaderboard,
        announcements,
        attempts,
        toast,
        notify,
        clearToast: () => setToast(null),
        refreshSharedData,
        refreshSupabaseStatus,
        signUp,
        signIn,
        loginAsDemo,
        signOut,
        updateProfile,
        recordQuizAttempt
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
