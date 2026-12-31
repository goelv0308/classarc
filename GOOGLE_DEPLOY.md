# Deploying ClassArc on Google

ClassArc is ready to deploy on **two official Google platforms**. Choose **Firebase Hosting** if you want the easiest free HTTPS deploy with no credit card required, or **Google Cloud Run** if you want automatic deploys straight from GitHub (`goelv0308/classarc`).

---

## Option 1: Firebase Hosting (Recommended — Free Spark Plan)

Gives you a fast, global Google CDN link like `https://classarc-app.web.app` with free HTTPS and no credit card needed.

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and click **Add project** (e.g., `classarc-app`).
2. On your computer (or terminal with Node.js), clone your repo and install Firebase CLI:
   ```bash
   git clone https://github.com/goelv0308/classarc.git
   cd classarc
   npm install
   npm install -g firebase-tools
   ```
3. (Optional) Create `.env` with your **Supabase public keys** before building:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```
4. Build and deploy:
   ```bash
   firebase login
   firebase use --add   # pick the Firebase project you created
   npm run build
   firebase deploy --only hosting
   ```
5. Firebase prints your live public URL (`https://<your-project-id>.web.app`)!

> **Note:** `firebase.json` is already configured with SPA rewrites and static asset caching.

---

## Option 2: Google Cloud Run (Auto-Deploy from GitHub)

Deploys ClassArc from the included [`Dockerfile`](./Dockerfile) and [`nginx.conf`](./nginx.conf) (port `8080`, security headers enabled).

1. Go to [console.cloud.google.com/run](https://console.cloud.google.com/run) and select/create a Google Cloud project.
2. Click **Create Service** → choose **Continuously deploy from a repository (source or function)**.
3. Connect **GitHub** and select **`goelv0308/classarc`** (branch `main`).
4. Set **Build Type** to **Dockerfile** (`/Dockerfile`).
5. Under **Authentication**, choose **Allow unauthenticated invocations** (so students can open ClassArc publicly).
6. Click **Create** — Cloud Run builds and gives you a live HTTPS URL like `https://classarc-xxxxx.a.run.app`!
7. To bake your Supabase credentials into the build later, pass `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Cloud Build substitution/build args — or connect them inside **Admin Studio → Supabase Setup**!
   - Never expose your Supabase `service_role` key anywhere in frontend builds.

---

## Final Step After Publishing
1. Open your live Google URL and sign up with your email.
2. In **Supabase → SQL Editor**, make yourself Owner Admin:
   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Vivaan Goel'
   where email = 'your-email@example.com';
   ```
3. Open **Admin Studio → Questions** and click **Sync Starter Bank** to upload all built-in Class 1–12 questions.
