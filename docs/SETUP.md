# Setup guide: GitHub, Supabase, Vercel

Menu names in the Supabase, GitHub and Vercel dashboards change from time to time. If a label differs slightly, look for the closest match.

Do the parts in order: **0 → 1 → 2 → 3 → 4**. Keep a notes file open to collect the values marked 📝.

---

## 0. Get the code onto GitHub

1. Unzip `webdesktop.zip`. You should see `package.json`, `src`, `public`, `supabase`, `docs` directly inside the `webdesktop` folder.
2. Open your repo on GitHub. Click the branch dropdown, type `dev/fresh-desktop`, and choose **Create branch**.
3. Press the `.` key. The web editor opens.
4. In the file list, delete the old files (not `.git`).
5. Drag the **contents** of the `webdesktop` folder into the file list. **`package.json` must end up at the repo root**, not inside a subfolder, or Vercel will not detect Next.js.
6. Click the Source Control icon, write a message, and **Commit & Push** to `dev/fresh-desktop`.

## 1. Run it locally (optional, recommended)

1. Install Node.js (the LTS version) from nodejs.org.
2. In a terminal, in the project folder: `npm install`, then `npm run dev`.
3. Open http://localhost:3000. You should see the desktop with the sky wallpaper.
4. Try it: open File Explorer, make a folder, upload a file, drag the file into the folder, reload the page (it should still be there).

If you skip this, use the Vercel preview (part 3) as your first test.

## 2. Supabase

### 2.1 Create the project
1. Go to supabase.com and sign up (GitHub sign-in is fine).
2. **New project**. Choose an organization, a name, and a strong database password (📝 save it). Pick the region closest to your visitors (for the Philippines, Singapore). Choose the free plan.
3. Wait a couple of minutes until the project is ready.

### 2.2 Create the tables and security rules
1. Left menu → **SQL Editor** → **New query**.
2. Open `supabase/migrations/0001_init.sql` from this project, copy everything, paste it in, and click **Run**.
3. You should see “Success”. Check:
   - **Table Editor** lists `admins`, `desktop_config`, `nodes`. `nodes` already has Documents, Pictures, Videos.
   - **Storage** lists a bucket called `assets`.

If you get an error mentioning `nulls not distinct`, your database is older than Postgres 15. Create a new project instead.

### 2.3 Create a GitHub OAuth app
1. On GitHub: your profile picture → **Settings** → **Developer settings** → **OAuth Apps** → **New OAuth App**.
2. Fill in:
   - Application name: anything (for example “My Web Desktop”).
   - Homepage URL: your site address (for now `http://localhost:3000`; you can change it later).
   - Authorization callback URL: `https://<your-project-ref>.supabase.co/auth/v1/callback`.
     Supabase shows the exact value in **Authentication → Sign In / Providers → GitHub** (“Callback URL”). Copy it from there.
3. **Register application**. Copy the **Client ID** (📝).
4. Click **Generate a new client secret**, copy it right away (📝). GitHub shows it only once.

### 2.4 Turn on GitHub login
1. Supabase → **Authentication** → **Sign In / Providers** → **GitHub**.
2. Enable it, paste the Client ID and Client Secret, **Save**.

### 2.5 Allow your site addresses
1. Supabase → **Authentication** → **URL Configuration**.
2. **Site URL**: your Vercel production address (you will know it after part 3; use `http://localhost:3000` until then).
3. **Redirect URLs**, add each of these:
   - `http://localhost:3000/**`
   - `https://<your-vercel-project>.vercel.app/**`
   - for preview builds: `https://<your-vercel-project>-*.vercel.app/**`
   (use your real project name; do not use a bare `https://*.vercel.app/**`)
4. Save.

### 2.6 Make yourself the admin
1. Open `https://api.github.com/users/iririrish` in a browser. Find the line `"id": 12345678`. That number (📝) is your GitHub id. It is **not** your username.
2. Supabase → **SQL Editor** → new query, run:
   ```sql
   insert into public.admins (github_id) values ('12345678');
   ```
   (replace with your number, keep the quotes)

### 2.7 Get the project keys
1. Supabase → **Project Settings** → **API** (or **API Keys**).
2. Copy the **Project URL** (📝 looks like `https://abcd1234.supabase.co`) and the **anon** public key (📝). If your dashboard shows a “publishable” key instead, use that one. If one does not work, try the other.
3. **Never** use or share the `service_role` / “secret” key. This project does not need it.

### 2.8 Local environment file
In the project folder, copy `.env.example` to `.env.local` and fill in:
```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```
Restart `npm run dev`. `.env.local` is already ignored by Git. Do not commit it.

## 3. Vercel

### 3.1 Import the project
1. Go to vercel.com and sign up with GitHub (the free Hobby plan is fine).
2. **Add New… → Project**. Pick your repo. If it is not listed, click **Adjust GitHub App Permissions** and allow that repo.
3. Check the settings: Framework Preset **Next.js** (auto), Root Directory `./`. Leave build commands as default.

### 3.2 Environment variables
Before clicking Deploy, open **Environment Variables** and add both, for all environments (Production, Preview, Development):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL from 2.7 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / publishable key from 2.7 |

These values are baked in at build time. If you change them later, **redeploy**.

### 3.3 Which branch is the live site
Vercel treats your repo’s default branch (`main`) as Production. `main` still has your old code, so for now:
1. Project → **Settings** → **Git** (or **Environments → Production → Branch Tracking**).
2. Set the **Production Branch** to `dev/fresh-desktop`.
3. Later, when you merge into `main`, set it back to `main`.

(Preview deployments from other branches are protected by Vercel login by default, so visitors cannot open them. A production branch is public.)

### 3.4 Deploy and read the build log
1. Click **Deploy**, or if it already deployed `main`, push a commit to `dev/fresh-desktop`.
2. If the build fails, open the log and look at the first red error. Common ones:

| Error says | Fix |
|---|---|
| `has no exported member 'SomethingIcon'` | That icon name does not exist. Pick another from the Fluent icon catalog, or paste the error to me. |
| `Cannot find module '…'` | A package is missing from `package.json`. Paste the error. |
| `No Next.js version detected` | `package.json` is not at the repo root (see 0.5). |
| TypeScript error with a file and line | Paste the full error to me. |

### 3.5 Finish wiring
1. Copy your production address (`https://<project>.vercel.app`).
2. Supabase → Authentication → URL Configuration: set **Site URL** to it and check the Redirect URLs from 2.5.
3. GitHub OAuth app → set **Homepage URL** to it. Keep the callback URL as the Supabase one.
4. Redeploy if you changed any environment variable.

### 3.6 Custom domain (optional)
Project → **Settings → Domains** → add your domain and follow the DNS instructions. Then add the new domain to Supabase Site URL and Redirect URLs.

## 4. Test everything

| # | Do this | Expect |
|---|---|---|
| 1 | Open the site | Desktop with sky wallpaper |
| 2 | Start button → type “note” | Notes appears; opening it works |
| 3 | File Explorer → Documents → try New folder | The button is disabled and the folder shows a lock (read-only for visitors) |
| 4 | File Explorer → This PC → New folder, upload a file | Works, survives a page reload |
| 5 | Open `/admin` in a private window | “Sign in with GitHub” |
| 6 | Sign in | The desktop opens with an **Admin Console** app |
| 7 | Explorer → Documents → upload a PDF | It appears marked “(draft)” |
| 8 | Open the public site in another window | The PDF is not there yet |
| 9 | Admin Console → **Publish** | “Published” message |
| 10 | Reload the public site (wait up to a minute) | The PDF is in Documents; visitors can open and download it, not delete it |

## 5. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| GitHub says `redirect_uri` mismatch | The OAuth app callback must be exactly the Supabase one from 2.3. |
| After sign-in you land on the home page or see an error in the address | Your site address is missing from Supabase Redirect URLs (2.5). |
| “This GitHub account isn’t authorized” | The `admins` row is missing, or you stored your username instead of the numeric id (2.6). |
| Admin Console says save or publish failed | You are not recognized as admin, or the migration did not finish. Re-run the SQL check in 2.2. |
| Upload fails | File is over 10 MB (admin) or 25 MB (visitor), or browser storage is full. |
| Wallpaper does not change for visitors | You did not click Publish, or the 60-second cache has not expired. |
| Site works but `/admin` says “Supabase isn’t configured” | The two environment variables are missing in Vercel. Add them and redeploy. |
| Site stopped responding after weeks of no use | Free Supabase projects can pause when unused. Open the Supabase dashboard and restore the project. |
