# TimeWise — Personal Life Management

A responsive TimeWise personal organizer for Vercel, built with HTML, CSS and vanilla JavaScript, with Supabase authentication and cloud data sync.

## Features
- Sign up, sign in, sign out, and password reset email
- User profiles and role-protected admin panel
- Per-account cloud sync for TimeWise app data
- Dashboard, tasks, calendar and smart reminders
- Fitness and gym workout log
- Vacation and travel planner
- Personal finance / expense tracker
- Health habits, focus timer, reports and JSON backup
- Responsive blue-and-white design and custom TimeWise logo

## Important: one-time setup required
The package is ready to deploy, but real account login and cloud sync require your own free Supabase project. Never share your Supabase password or service-role key. Only the project URL and anon/publishable key belong in `config.js`.

### 1. Create Supabase project
1. Go to https://supabase.com and create a project.
2. In the Supabase project, open **Project Settings → API** (or **Data API**) and copy the **Project URL** and **anon / publishable key**.
3. Open `config.js` in this project.
4. Replace `https://YOUR-PROJECT.supabase.co` with your Project URL.
5. Replace `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` with your anon/publishable key.
6. Save the file. The anon key is designed for browser use; database Row Level Security below protects each account's data. Never put a service-role/secret key in this project.

### 2. Create database tables and security policies
1. In Supabase, open **SQL Editor → New query**.
2. Open `supabase-setup.sql` from this project, copy all its contents into the SQL editor, and click **Run**.
3. This creates profiles, per-user cloud storage, row-level security, and a registration trigger.
4. In **Authentication → URL Configuration**, set the Site URL to your deployed Vercel URL after the first deployment. Add that URL to Redirect URLs as well. For local testing, add `http://localhost:3000/**` if needed.
5. Configure email confirmation as desired in **Authentication → Providers → Email**. If confirmation is enabled, users must confirm their email before signing in.

### 3. Deploy to Vercel
1. Extract this ZIP.
2. Create a GitHub repository and upload the contents of the `timewise-vercel` folder to the repository root (including `config.js` and `supabase-setup.sql`).
3. Go to https://vercel.com/new and import the repository.
4. Select **Other** as Framework Preset.
5. Leave Build Command and Output Directory defaults/empty (static site; no build step required).
6. Deploy.
7. Copy your Vercel domain into Supabase **Authentication → URL Configuration** as Site URL and Redirect URL.
8. Redeploy if you edited `config.js` after your first deployment.

### 4. Create the administrator account
1. Open your deployed TimeWise site and use **Create an account** to register your own account.
2. Confirm your email if Supabase email confirmation is enabled, then sign in.
3. In Supabase **SQL Editor**, run this command, replacing the email with the email you registered:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
   ```
4. Sign out of TimeWise and sign back in. The **Admin panel** menu will appear for that account.
5. New registrations are always assigned the `user` role. Users cannot grant themselves admin access from the website.

## How account data works
After Supabase is configured, each signed-in account's TimeWise data is stored in `public.user_data` and protected by Row Level Security. Users can only read and update their own record. The admin panel can list account profiles, but it does not expose their private task, travel, health, or expense data.

## Notifications
Browser reminders require notification permission and the TimeWise page to remain open. Email password reset uses Supabase Auth. Background push/email task reminders are not included because they require a separately configured push/scheduling provider.

## Troubleshooting
- **Authentication setup required:** `config.js` still has placeholder values, or the file was not redeployed.
- **Invalid API key / Failed to fetch:** confirm the Supabase Project URL and anon/publishable key in `config.js`.
- **Database relation missing:** run `supabase-setup.sql` in the Supabase SQL Editor.
- **Sign-up succeeds but sign-in is blocked:** check whether email confirmation is enabled and confirm the message sent by Supabase.
- **Admin panel not visible:** run the admin promotion SQL for your own registered email, then sign out and sign back in.
