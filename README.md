# ClassArc

**Safe, ad-free learning and quiz platform for Classes 1 to 12 across all major boards.**

> Created by **Vivaan Goel · Age 14** — Founder & Lead Student Developer

## Features
- **Classes 1–12 & All Boards**: CBSE, ICSE, ISC, IB, IGCSE, NIOS, Maharashtra, UP, Karnataka, Tamil Nadu, West Bengal, Gujarat, Rajasthan, and Other boards.
- **Full Auth & Profiles**: Sign up, log in, log out, edit class/board/bio/daily goal, safe curated avatars, privacy toggles (hide from scoreboard or show initials only), badges, and JSON progress export.
- **Personal Dashboard**: Tracks quizzes completed, questions answered, questions answered correctly, accuracy %, daily goal, XP level, streak, and subject-wise accuracy bars.
- **Interactive Quiz Engine**: Filter by class, board, subject, difficulty, and count; Daily Challenge; optional timer; instant explanations; answer review; and one-tap **Report Question** modal.
- **Privacy-First Scoreboard**: Top 3 podium and ranked table filterable Global / By Class / By Board. Emails are never exposed publicly.
- **Owner Admin Studio**: Analytics overview, Question Bank CRUD + JSON import/export + one-click starter bank sync, Student Directory (role/status moderation), Reports review queue, Announcements manager, Boards toggle, and Supabase Setup tab.
- **Light & Dark Theme**: Accessible, responsive Vanilla CSS design system honoring system preferences.
- **Supabase Ready**: Complete PostgreSQL schema with Row Level Security (RLS), atomic `submit_quiz_attempt` RPC, and safe `public_leaderboard` view.

## Quick Start
```bash
npm install
npm run dev
```

ClassArc runs immediately in **Demo Mode** (persisted in your browser) so you can explore every feature right away.

## Connect Supabase & Publish Live
See [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) for the step-by-step guide to:
1. Run [`supabase/schema.sql`](./supabase/schema.sql) in your Supabase SQL Editor.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (via `.env` or **Admin Studio → Supabase Setup**).
3. Promote your account to `admin`.
4. Deploy live on **Google (Firebase Hosting / Cloud Run)** — see [`GOOGLE_DEPLOY.md`](./GOOGLE_DEPLOY.md) — or **Vercel / Netlify**.

## Tech Stack
- React 19 + Vite
- Vanilla CSS (Light & Dark Design System)
- Supabase Auth, PostgreSQL & Row Level Security
- Lucide Icons
