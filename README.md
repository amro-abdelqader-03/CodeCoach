# CodeCoach

CodeCoach is a frontend practice platform built with Laravel 12, Blade, Tailwind CSS 4, and Vite.

## Run locally

From the Laravel application directory:

```bash
cd backend
composer install
npm install
```

Create Laravel's public storage link so generated challenge covers, uploaded images, and seeded shop artwork can be displayed:

```bash
php artisan storage:link
```

Start Laravel and Vite in separate terminals:

```bash
php artisan serve
npm run dev
```

Open `http://localhost:8000/admin/login` to sign in to the admin frontend.

To build production assets:

```bash
npm run build
```

After running migrations, `php artisan db:seed` adds 100 repeatable demo learner accounts (`learner001@smartcoach.test` through `learner100@smartcoach.test`) and sample shop rewards priced in coins and XP. Their local demo password is `password`.

## Project links

- [Trello board](https://trello.com/invite/b/6b0b2bf2299898a543ee1985/ATTIebe85808ae538ef1fea7d89d34da6900E87C9FE2/smartcoash)
- [Figma design](https://www.figma.com/design/IZhVnVtVbPx2cYUdYs8nxe/Untitled?node-id=0-1&t=lfZJvh9Mh83TPu9z-1)

## Pages

Public pages are defined in `backend/routes/web.php` and rendered from `backend/resources/views/pages` with the shared `layouts/app.blade.php` layout. The standalone admin frontend lives in `admin frontend/` and is served by Laravel from `/admin`.

| Page | Route |
| --- | --- |
| Home | `/` |
| How it works | `/how-it-works` |
| Gamification | `/gamification` |
| Rewards shop | `/shop` |
| Challenges | `/challenges` |
| Create a challenge | `/challenges/create` |
| Challenge details | `/challenges/{challenge}` |
| AI Coach status | `/ai-evaluation` |
| AI evaluation result | `/ai-evaluation/{submission}` |
| Peer evaluations | `/peer-evaluations` |
| Profile | `/profile` |
| Admin sign in | `/admin/login` |
| Admin dashboard and sections | `/admin/dashboard.html`, `/admin/users.html`, `/admin/challenges.html`, `/admin/evaluations.html`, `/admin/appointments.html`, `/admin/reports.html`, `/admin/settings.html` |

The original static HTML files remain in `frontend/` as design references. Shared image assets are served from `backend/public/images`.

Challenge generation uses Vizra ADK `0.0.48` with Ollama through Prism. Set `OLLAMA_URL=http://127.0.0.1:11434/` and `OLLAMA_MODEL=qwen2.5:7b` in `backend/.env`, and pull the model with `ollama pull qwen2.5:7b`. Website URLs are downloaded and summarized locally before Ollama drafts the challenge. Screenshot generation requires a vision model configured with `OLLAMA_VISION_MODEL`; `qwen2.5:7b` is text-only. Challenge covers are generated as local SVG artwork and do not use an image model. Run `php artisan migrate` from `backend/` to create the agent session and trace tables required by Vizra ADK.

Learner-created challenges start as private drafts and can be published after the creator completes every task and passes three human evaluations with scores of at least 80. The challenge library lists published challenges separately from a signed-in learner's own challenges. Learners upload one UTF-8 source file per task (HTML, CSS, JS, JSX, TS, TSX, Vue, JSON, or TXT, up to 2 MB). Tasks unlock in order; each file gets its own local Ollama review, and its score, summary, strengths, and weaknesses are stored in `challenge_submissions`. An AI score of 80 or higher awards 10 XP once for that task. Human evaluation becomes available after all challenge tasks are complete and their AI reviews finish; one evaluation covers every task. Each account starts with 5 evaluation points. Booking transfers 1 point from the learner to the evaluator. Learner cancellations do not refund the point; evaluator cancellations remove their point and return it to the learner. Either participant can cancel until 15 minutes before the appointment, then again from 15 minutes after its start if someone is absent. Evaluation slots can be offered up to five days ahead, last no more than two hours, and contain bookable 15-minute appointments. Evaluators score the whole challenge using ten yes/no criteria worth 10 points each. Passing the third human evaluation awards 5 coins. The AI Coach is a chat powered by the configured local Ollama model.

Admin reports use live platform records and can be filtered to the last 7 days, 30 days, or 12 months. The export action downloads the selected report as CSV.

Evaluation appointment times use `APP_TIMEZONE`, which defaults to `Asia/Amman` and can be overridden in `backend/.env`.

## Admin API

Admin data endpoints are served under `/api/admin` and require a Sanctum token with the `admin` ability belonging to an administrator account. The admin sign-in page calls `POST /api/admin/login`, keeps the returned token for the current browser tab, and sends it as a Bearer token to the protected API. Admin pages check `/api/admin/me` before loading and return to `/admin/login` when the token is missing or rejected. To create an admin account, seed the database with `php artisan db:seed` or configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` for `AdminUserSeeder`.

```json
{
  "email": "admin@example.com",
  "password": "your-password",
  "device_name": "admin-client"
}
```

Send the returned token as `Authorization: Bearer <token>` and include `Accept: application/json`. The API includes `/me`, `/dashboard`, and list, detail, create, update, and delete endpoints for `/users`, `/challenges`, `/appointments`, and `/shop-items`; it also exposes `/challenges/generate`, read-only `/evaluations`, `/reports`, and `/settings`, and a CSV `/reports/export` endpoint. `/evaluations` returns paginated challenge submissions with their AI and peer review details. `POST /api/admin/logout` revokes the current token.

Run `php artisan migrate` from `backend/` after installing dependencies to create the Sanctum personal access token table along with the application's other tables.
