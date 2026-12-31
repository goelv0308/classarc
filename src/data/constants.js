export const APP_NAME = 'ClassArc';
export const APP_TAGLINE = 'Smart, safe quizzes for Classes 1–12 across all boards.';

export const CREATOR_INFO = {
  name: 'Vivaan Goel',
  age: 14,
  role: 'Founder & Lead Student Developer',
  location: 'India',
  badge: 'Built by Vivaan Goel · Age 14',
  position: 'Safe Student Learning Platform · Classes 1–12',
  mission:
    'I built ClassArc so every student from Class 1 to Class 12 — whether in CBSE, ICSE, IB, IGCSE, NIOS, or any State Board — has one clean, fast, ad-free place to practice daily, track real progress, and learn safely.',
  safetyPromises: [
    {
      title: 'Zero Ads & Zero Trackers',
      description: 'No pop-ups, no ad networks, and no distractions while students study.'
    },
    {
      title: 'Privacy-First Leaderboards',
      description: 'Emails and school contact details are never exposed publicly. Students can even show initials only.'
    },
    {
      title: 'Supabase Row Level Security',
      description: 'Database policies lock student accounts, prevent score tampering, and restrict Admin tools strictly to authorized admins.'
    },
    {
      title: 'Student-Safe Community',
      description: 'Curated avatars instead of open file uploads, no unmoderated chat rooms, and one-tap question reporting.'
    }
  ]
};

export const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

export const DEFAULT_BOARDS = [
  { code: 'CBSE', name: 'Central Board of Secondary Education', shortName: 'CBSE', region: 'National', active: true },
  { code: 'ICSE', name: 'Indian Certificate of Secondary Education', shortName: 'ICSE', region: 'National', active: true },
  { code: 'ISC', name: 'Indian School Certificate (11–12)', shortName: 'ISC', region: 'National', active: true },
  { code: 'IB', name: 'International Baccalaureate', shortName: 'IB', region: 'International', active: true },
  { code: 'IGCSE', name: 'Cambridge IGCSE / International', shortName: 'IGCSE', region: 'International', active: true },
  { code: 'NIOS', name: 'National Institute of Open Schooling', shortName: 'NIOS', region: 'National', active: true },
  { code: 'MH', name: 'Maharashtra State Board (MSBSHSE)', shortName: 'MH Board', region: 'State', active: true },
  { code: 'UP', name: 'Uttar Pradesh Board (UPMSP)', shortName: 'UP Board', region: 'State', active: true },
  { code: 'KA', name: 'Karnataka State Board (KSEAB)', shortName: 'KA Board', region: 'State', active: true },
  { code: 'TN', name: 'Tamil Nadu State Board (TNBSE)', shortName: 'TN Board', region: 'State', active: true },
  { code: 'WB', name: 'West Bengal Board (WBBSE/WBCHSE)', shortName: 'WB Board', region: 'State', active: true },
  { code: 'GJ', name: 'Gujarat State Board (GSEB)', shortName: 'GJ Board', region: 'State', active: true },
  { code: 'RJ', name: 'Rajasthan State Board (RBSE)', shortName: 'RJ Board', region: 'State', active: true },
  { code: 'OTHER', name: 'Other State / Global Board', shortName: 'Other Board', region: 'All', active: true }
];

export const SUBJECTS = [
  'Mathematics',
  'Science',
  'EVS',
  'English',
  'Social Studies',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Economics',
  'General Knowledge'
];

export const SUBJECT_COLORS = {
  Mathematics: '#0F766E',
  Science: '#0284C7',
  EVS: '#15803D',
  English: '#B45309',
  'Social Studies': '#9A3412',
  Physics: '#0369A1',
  Chemistry: '#047857',
  Biology: '#16A34A',
  'Computer Science': '#334155',
  Economics: '#A16207',
  'General Knowledge': '#475569'
};

export function getRecommendedSubjectsForGrade(grade) {
  if (grade <= 2) return ['Mathematics', 'English', 'EVS', 'General Knowledge'];
  if (grade <= 5) return ['Mathematics', 'EVS', 'Science', 'English', 'Social Studies', 'General Knowledge'];
  if (grade <= 8) return ['Mathematics', 'Science', 'English', 'Social Studies', 'Computer Science', 'General Knowledge'];
  if (grade <= 10) return ['Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 'Social Studies', 'Computer Science'];
  return ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Economics', 'English'];
}

export const AVATARS = ['🦉', '🦊', '🚀', '📚', '🌿', '🔭', '⚡', '🎯', '🐼', '🦁', '🧭', '✨'];

export const AVATAR_COLORS = [
  { id: 'teal', label: 'Teal', bg: '#0F766E', soft: '#E6F4F1' },
  { id: 'ocean', label: 'Ocean', bg: '#0369A1', soft: '#E0F2FE' },
  { id: 'forest', label: 'Forest', bg: '#15803D', soft: '#DCFCE7' },
  { id: 'amber', label: 'Amber', bg: '#B45309', soft: '#FEF3C7' },
  { id: 'slate', label: 'Slate', bg: '#334155', soft: '#E2E8F0' },
  { id: 'coral', label: 'Terracotta', bg: '#C2410C', soft: '#FFEDD5' }
];

export function getAvatarColor(colorId) {
  return AVATAR_COLORS.find((c) => c.id === colorId) || AVATAR_COLORS[0];
}

export function getLevelInfo(xp = 0) {
  const level = Math.floor(xp / 250) + 1;
  const currentLevelXp = (level - 1) * 250;
  const nextLevelXp = level * 250;
  const progress = Math.min(100, Math.round(((xp - currentLevelXp) / 250) * 100));
  return { level, progress, xpIntoLevel: xp - currentLevelXp, xpNeeded: 250, nextLevelXp };
}

export const BADGE_DEFINITIONS = [
  {
    id: 'first-quiz',
    name: 'First Step',
    description: 'Complete your first quiz on ClassArc.',
    icon: 'Compass',
    check: (p) => p.quizzesTaken >= 1
  },
  {
    id: 'streak-3',
    name: '3-Day Streak',
    description: 'Practice 3 days in a row.',
    icon: 'Flame',
    check: (p) => p.streak >= 3
  },
  {
    id: 'ten-correct',
    name: 'Sharp Mind',
    description: 'Answer 10+ questions correctly.',
    icon: 'CheckCircle2',
    check: (p) => p.questionsCorrect >= 10
  },
  {
    id: 'fifty-correct',
    name: 'Quiz Scholar',
    description: 'Answer 50+ questions correctly.',
    icon: 'Award',
    check: (p) => p.questionsCorrect >= 50
  },
  {
    id: 'accuracy-80',
    name: 'Precision Pro',
    description: 'Hold 80%+ accuracy with at least 15 answered.',
    icon: 'Target',
    check: (p) => p.questionsAnswered >= 15 && p.questionsCorrect / p.questionsAnswered >= 0.8
  },
  {
    id: 'xp-500',
    name: 'Rising Star',
    description: 'Earn 500+ total XP across quizzes.',
    icon: 'Sparkles',
    check: (p) => p.xp >= 500
  }
];

export function formatPublicName(fullName, useInitials = false) {
  if (!fullName) return 'Student';
  if (!useInitials) return fullName;
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function getAccuracy(correct = 0, answered = 0) {
  if (!answered) return 0;
  return Math.round((correct / answered) * 100);
}
