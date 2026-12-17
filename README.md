# Rozhan Studio

Mobile-first Sorani/English subtitle workspace (React + Vite + Supabase).

## Run locally
1. Install Node.js 20+.
2. Copy `.env.example` to `.env` and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. In Supabase SQL Editor, run `supabase.sql`.
4. Run `npm install`, then `npm run dev`.

## Deploy
Build with `npm run build`. Deploy `dist/` to a static host (Vercel, Netlify, or GitHub Pages with a base-path adjustment).

## Privacy model
Project rows and source-file objects are scoped to the signed-in user by Supabase RLS policies. This protects one user from another through the app. The Supabase project owner/organization administrators and anyone holding a service-role key can still access hosted data. Do not put a service-role key in frontend code. Use a trusted Supabase project and enable email confirmation / strong account security.

## Included in this starter
- Email/password sign-up and sign-in
- SRT/VTT text import and SRT export
- Subtitle block editing, add/delete, search
- Name replacement and basic dash/whitespace cleanup
- Timecode format validation
- Side-by-side text comparison by subtitle index
- User-scoped cloud project records and private Storage bucket

Not yet included: production-grade VTT serialization, full Sorani spellchecking/grammar engine, heatmap diff, advanced block merge/transfer, timecode-preserving multi-file workflows, password reset UI, rate limiting, automated tests, and deployment secrets configuration. These should be implemented and tested before production use.
