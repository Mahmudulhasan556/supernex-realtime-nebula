# SUPERNEX Realtime Nebula Edition

Production-ready React/Vite storefront with:

- Midnight-purple animated nebula and plasma background
- Unique glow identity for every bot
- Click ripple and page-motion interactions
- Supabase email/password authentication
- Realtime customer profiles, orders, transactions and expiry updates
- Admin order management protected by database Row Level Security

## 1. Install

```powershell
npm install
```

## 2. Create the realtime database

1. Create a project at Supabase.
2. Open **SQL Editor**.
3. Run the complete file: `supabase/schema.sql`.
4. Open **Project Settings → API** and copy the Project URL and publishable key.
5. Copy `.env.example` to `.env.local` and paste the values.

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Never place a Supabase secret/service-role key in this website.

## 3. Create the admin account

1. Run the website and register your real admin email.
2. Confirm the email if Supabase asks for verification.
3. Run this once in Supabase SQL Editor, replacing the email:

```sql
update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.id = u.id and lower(u.email) = lower('YOUR_ADMIN_EMAIL@gmail.com');
```

Log out and log back in. The account will open the admin panel.

## 4. Run locally

```powershell
npm run dev
```

## 5. Production build

```powershell
npm run build
npm run preview
```

Upload the generated `dist` folder to your hosting provider, or connect the project folder to Vercel/Netlify. Add both environment variables in the hosting dashboard before deploying.

## Important

- Without `.env.local`, the site runs in local demo mode for design testing.
- With Supabase variables, accounts and orders synchronize live across devices.
- Customers never submit OTP, PIN or payment passwords—only sender account and transaction ID.

### Safe production behavior

Local demo accounts work only under `npm run dev` when Supabase variables are absent. A production build without Supabase configuration shows a setup-required screen instead of exposing local demo/admin access.
