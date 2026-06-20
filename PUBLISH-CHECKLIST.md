# SUPERNEX Publish Checklist

1. Install Node.js LTS and run `npm install`.
2. Create a Supabase project.
3. Run `supabase/schema.sql` in the Supabase SQL Editor.
4. Copy `.env.example` to `.env.local` and add your Project URL and publishable key.
5. Register your admin email on the website.
6. Run the admin promotion SQL shown in `README.md`.
7. Test with two browsers: one customer account and one admin account.
8. Submit a test order and confirm it appears instantly in the admin panel.
9. Change the test order to Active and confirm the customer sees the change and expiry date.
10. Run `npm run build`.
11. Deploy the project with build command `npm run build` and output folder `dist`.
12. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the hosting provider's environment variables.
13. In Supabase Authentication URL settings, set your production website URL.
14. Never add a Supabase secret or service-role key to frontend environment variables.
15. Never ask customers for payment OTP, PIN, password, or verification code.
