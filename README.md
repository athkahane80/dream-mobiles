# Dream Mobiles

Premium showroom website plus internal shop management software for Dream Mobiles, built with Next.js and Supabase.

## Features

- Public website for new mobiles, second-hand mobiles, buyback leads, and contact inquiry
- Secure admin panel for inventory, purchases, sales, billing-ready records, customers, and settings
- Multiple product images supported by pasting one public image link per line; the first image becomes the cover image
- Branded invoice preview, print/PDF export, and one-click WhatsApp invoice sharing
- Demo mode fallback when Supabase keys are not configured
- Supabase-ready SQL schema with auth, RLS, storage-friendly image fields, and public catalog policies

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Supabase Setup

1. Copy `.env.example` to `.env.local`
2. Add your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Run `supabase/schema.sql` in the Supabase SQL editor
4. Create your first admin user in Supabase Auth
5. Update that user's role to `owner` inside `public.profiles`

Until those environment variables are added, the project runs in demo mode with local browser storage.

## Demo Login

- Email: `owner@dreammobiles.in`
- Password: `dream@123`
