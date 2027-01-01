# Recipe Forge

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](package.json) [![React](https://img.shields.io/badge/React-18-149ECA?logo=react&logoColor=white)](package.json) [![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](package.json) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-supported-4169E1?logo=postgresql&logoColor=white)](README.md)
[![CI](https://github.com/drakeg/revitalized-recipe-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/drakeg/revitalized-recipe-forge/actions/workflows/ci.yml) [![License](https://img.shields.io/github/license/drakeg/revitalized-recipe-forge)](LICENSE) [![Release](https://img.shields.io/github/v/release/drakeg/revitalized-recipe-forge?display_name=tag)](https://github.com/drakeg/revitalized-recipe-forge/releases) [![Issues](https://img.shields.io/github/issues/drakeg/revitalized-recipe-forge)](https://github.com/drakeg/revitalized-recipe-forge/issues) [![PRs](https://img.shields.io/github/issues-pr/drakeg/revitalized-recipe-forge)](https://github.com/drakeg/revitalized-recipe-forge/pulls)

Paste a recipe, upload it or give its web address, and get a healthier version. Anyone can build a free 7-day meal plan at `/planner` without an account. Signed-in people can save recipes, plan meals, build shopping lists and message each other. React, TypeScript and Vite, with a small server and any PostgreSQL 15+.

## Run it

```bash
npm ci
cp .env.example .env.local   # point DATABASE_URL at an empty database
npm run dev                  # site and API on http://localhost:8080
```

The tables are created on the first request. Open `/setup` to create the admin account.

## Recipe book and collections

From the dashboard, Premium members can add recipes manually without an AI key or convert a recipe using analysis. Use Edit to revise saved content; the original imported text remains unchanged. Collections are private and can contain multiple recipes; removing membership does not delete the recipe. Ingredient lists and common Markdown tables are supported in shopping lists. To share externally, copy the recipe text instead of a private link.

## Free meal planner

`/planner` is open to everyone: 55 recipes, swaps, a grocery list and a PDF, all worked out in the browser. It started as [PostDose](https://github.com/drakeg/postdose). A plan can be kept on the device, or saved to any account (Premium not needed) as a meal plan, a shopping list and recipes. What is saved never includes the shot day or anything about medicines. The meals are general ideas, not a nutrition prescription; keep that note on the page and in the PDF.

## Nutrition and swaps

Calories, fat, sodium and protein per serving are worked out from the ingredient list with built-in USDA values (Standard Reference 28, public domain). The AI is told not to give numbers, and any it adds are removed, including from recipes saved earlier. A recipe needs a line like "Serves 4" and amounts for its main ingredients; otherwise the page says why there is no estimate and shows no number. Up to three optional swaps, such as Greek yogurt for sour cream, sit under a recipe until someone opens them.

The code is in `src/lib/nutrition/`, copied from [lost-plates](https://github.com/drakeg/lost-plates). To add foods, edit the list in `scripts/build-foods.mjs` and run it on a folder holding the SR28 text files.

## Host it

- **Vercel (free plan works):** import the repo, add `DATABASE_URL` (a free [Neon](https://neon.tech) database works), deploy, then open `/setup` **straight away**. Whoever gets there first is the admin.
- **Any machine with Node 22.12 or later:** `npm ci && npm run build && DATABASE_URL=… npm start`.

Lovable's preview and Publish button serve only the pages, not `/api`, so sign-in and saving don't work there.

Two features need a key, and say so politely without one. `.env.example` lists every setting.

- `DEEPSEEK_API_KEY` analyzes recipes. Each person has a daily limit, and `ANALYZE_DAILY_LIMIT` caps the whole site.
- `STRIPE_SECRET_KEY` sells Premium at $9.99 a month. Turn on the customer portal in Stripe's settings so people can cancel.

Admins have Premium. To give it to someone else for free, run this in the database:

```sql
insert into subscribers (user_id, email, subscribed, subscription_tier)
select id, email, true, 'Premium' from profiles where email = 'someone@example.com'
on conflict (user_id) do update set subscribed = true, subscription_tier = 'Premium';
```

## Accounts

Sign-in is this app's own code, from [madmallard-auth-starter](https://github.com/drakeg/madmallard-auth-starter): scrypt passwords, HttpOnly cookie sessions, attempt limits, and an admin area at `/admin`. No login company is involved. Set `SMTP_URL`, `MAIL_FROM` and `APP_URL` to confirm addresses and email password resets. Without them, make a one-time link:

```bash
DATABASE_URL=… npm run reset-link -- someone@example.com https://your-site.example
```

New tables go in a new file in `db/migrations/` and in `server.config.js`. `server/app.js` has this app's own routes.

### If you have an old Supabase database

Accounts, passwords, recipes and subscriptions can move over in place. Back it up first (`pg_dump`), set `DATABASE_URL` to its *Transaction pooler* address plus `?sslmode=no-verify` and `CONVERT_SUPABASE_AUTH=yes`, then open `/api/health` once. It finishes completely or changes nothing. Remove `CONVERT_SUPABASE_AUTH` afterwards.

## Test

```bash
TEST_DATABASE_URL=postgres://postgres:postgres@localhost/scratch npm test   # wipes that database
```
