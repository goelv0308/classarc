# Connecting ClassArc to Supabase & Publishing

ClassArc works out of the box in **Local Demo Mode**, and connects to **Supabase** in under 5 minutes for real user accounts, cloud leaderboards, live questions, and a secure Admin Panel.

## Step 1: Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project (e.g., `classarc`).
2. Wait ~1 minute for your database to spin up.

## Step 2: Run the Database Schema
1. In your Supabase Dashboard, open **SQL Editor → New Query**.
2. Copy the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and paste it into the editor.
3. Click **Run**. This sets up:
   - `profiles`, `questions`, `quiz_attempts`, `boards`, `announcements`, `question_reports`
   - Automatic profile creation when students sign up
   - Safe `public_leaderboard` view (hides all emails/private details)
   - Strict **Row Level Security (RLS)** so students can never alter other students' data or make themselves admins
   - Server-side `submit_quiz_attempt` RPC to safely record scores, streaks, and XP

## Step 3: Get Your API Keys
1. In Supabase Dashboard, go to **Project Settings → API**.
2. Copy your **Project URL** and **anon / public key** (never share or paste your `service_role` key into frontend code!).
3. Either:
   - Create a `.env` file in this project (copy `.env.example`) with:
     ```env
     VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
     VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
     ```
   - **OR** open **Admin Panel → Supabase Setup** inside the running app to save your project URL and anon key for instant testing.

## Step 4: Make Yourself (Vivaan Goel) the Admin
1. Sign up inside ClassArc using your own email.
2. Open **Supabase Dashboard → SQL Editor** and run:
   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Vivaan Goel'
   where email = 'your-email@example.com';
   ```
3. Refresh ClassArc — the **Admin Studio** tab will now unlock automatically for your account and remain locked for everyone else.

## Step 5: Seed the Curated Question Bank into Supabase
1. Log in as Admin, open **Admin Studio → Questions**.
2. Click **Sync Starter Bank to Supabase** to upload all built-in Class 1–12 questions with one click (or import your own JSON question pack).

## Step 6: Publish ClassArc to Users
Recommended free hosting options:

### Option A — Vercel (Fastest)
1. Push this `classarc` folder to a GitHub repository.
2. Go to [vercel.com](https://vercel.com), click **Add New Project**, and select your repo.
3. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Click **Deploy** — you'll get a live HTTPS URL like `https://classarc.vercel.app`!

### Option B — Netlify
1. Push to GitHub and connect on [netlify.com](https://netlify.com).
2. Build command: `npm run build` · Publish directory: `dist`
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Site configuration → Environment variables**.
4. Deploy!

> **Safety reminder for Vivaan:** Because ClassArc is built for students aged 6–18 (Classes 1–12), keep Supabase **Email Confirmation** enabled in **Authentication → Providers → Email**, never commit `.env` to GitHub, and never expose your `service_role` key in client code.
