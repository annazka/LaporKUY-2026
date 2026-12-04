# LaporKUY!

LaporKUY! is a website for reporting infrastructure damage in Jakarta with a photo and location, then tracking its status and repair progress through completion. AI helps analyze photos and identify reports of the same damage. Reporters can earn points and redeem them for demo vouchers.

**Website:** [laporkuy.online](https://laporkuy.online)

**Stage:** First Draft Submission — MIA 2026

## Tech stack

| Area | Technology |
| --- | --- |
| Frontend and API | Next.js 16 (App Router), React 19, TypeScript |
| Styling and icons | CSS, Tailwind CSS 4, Lucide |
| Authentication | Supabase Auth |
| Database and photo storage | Supabase PostgreSQL and Storage |
| Photo analysis and comparison | Google Gemini API |
| Maps | Leaflet and OpenStreetMap |
| Image processing | Sharp |
| Hosting | Vercel |

## Run the project locally

### 1. Clone the repository and install dependencies

You’ll need **Node.js 22.13 or later**, npm, a Supabase project, and a Google Gemini API key for AI features.

```bash
git clone https://github.com/annazka/LaporKUY-2026.git
cd LaporKUY-2026
npm install
```

### 2. Configure the environment

Create an `.env.local` file in the project root.

```dotenv
SUPABASE_URL=https://PROJECT_ID.supabase.co
SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_MODEL=YOUR_GEMINI_MODEL_NAME
```

Replace the placeholders with your project’s values. Choose a Gemini model that supports image input and is available to your API key. The server reads these variables. Keep API keys and `.env.local` out of GitHub.

### 3. Set up Supabase

- For a new database, run the SQL files in [`supabase/migrations`](supabase/migrations) in filename order. Skip the initial migration if it has already been applied.
- In **Authentication → URL Configuration**, add `http://localhost:3000/auth/confirm` and `http://localhost:3000/auth/reset` to **Redirect URLs** for local testing.
- Install the email templates from [`supabase/templates`](supabase/templates) in the Supabase email settings. Update the domain in the templates to match your test environment.
- Public sign-up creates a resident account. To test the operator dashboard, assign the `operator` role through Supabase. See [`docs/setup-admin-account.sql`](docs/setup-admin-account.sql). The code includes no default admin password.

### 4. Start the app

```bash
npm run dev
```

Open **http://localhost:3000**. Photo analysis and report submission require valid Supabase and Gemini configuration.

To run a production build locally, use these commands.

```bash
npm run build
npm start
```

## Current progress

The first version covers resident reporting and operator workflows.

- **Landing page** with an introduction to LaporKUY!, an interactive walkthrough, report photos, a Jakarta map, report summaries, vouchers, an FAQ, and a footer. The background video changes with the time in Jakarta.
- **Resident accounts** with sign-up, email confirmation, sign-in, password recovery, a dashboard, a personal report list, and a point balance.
- **Report submission** with photo uploads, an AI-generated category and description, and location selection using a draggable map pin or GPS.
- **Duplicate report matching** based on the same category, a distance of up to 25 meters, and an AI photo comparison that identifies the same physical damage. Contributions from additional accounts count as upvotes. Each account counts once per case.
- **Repair tracking** with statuses, schedules, progress updates, target-date history, and the latest repair photo. Reporters can confirm the repair or request another inspection.
- **Operator dashboard** with an overview, a repair queue, report verification, an operations map, photo-backed progress updates, voucher management, and an audit log.
- **Points and vouchers** with a balance, a filterable catalog, and a demo redemption flow.

LaporKUY! is a **prototype**. Operators verify AI results. The app has no official government integration. Points and vouchers are for demonstration and have no real-world value.

## Code checks

```bash
npm run typecheck
npm test
npm run build
```

Run the SQL tests in [`tests`](tests) separately against an authorized development database.

## Development workflow

Develop changes on **`uji-coba`** and review them in a preview before merging into **`main`** for production. For design and interaction guidelines, see [`DESIGN.md`](DESIGN.md).
