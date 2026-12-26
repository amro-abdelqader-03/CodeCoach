# Smart Coach

Smart Coach is a frontend practice platform. React provides the learner experience and admin dashboard. Laravel provides JSON APIs, authentication, business rules, database access, file storage, and the local Ollama integrations.

## Run locally

Create a MySQL database named `smart_coach` (or set the database credentials below), then install backend dependencies and prepare Laravel:

```powershell
cd backend
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan config:clear
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

In a second terminal, install and run the React application:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite development server proxies `/api`, `/sanctum`, and `/storage` requests to Laravel on port 8000. Laravel redirects browser page requests to the configured `FRONTEND_URL` (default `http://localhost:5173`).

The default database connection is MySQL. Set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` in `backend/.env` before migrating. The seeders create an administrator and 100 demo learners (`learner001@smartcoach.test` through `learner100@smartcoach.test`, password `password`) with starter reward balances, plus sample stickers, avatars, and themes. Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` before seeding to set the administrator credentials.

For a production frontend hosted on a different origin, set `VITE_API_URL` in the frontend build environment to the API origin. Configure `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `SANCTUM_STATEFUL_DOMAINS` in Laravel for the deployed hosts. Keep the React and Laravel hosts on the same top-level domain when using Sanctum's cookie-based SPA authentication.

## React routes

| Area | Routes |
| --- | --- |
| Learner | `/`, `/how-it-works`, `/challenges`, `/challenges/:id`, `/challenges/create` |
| Learner account | `/login`, `/register`, `/profile`, `/progress`, `/shop` |
| Learning tools | `/ai-evaluation`, `/ai-evaluation/:submissionId`, `/peer-evaluations` |
| Admin | `/admin/login`, `/admin/dashboard`, `/admin/users`, `/admin/challenges`, `/admin/appointments`, `/admin/shop-items`, `/admin/evaluations`, `/admin/reports`, `/admin/settings` |

The frontend uses React Router and Axios. Admin requests use short-lived browser-tab Sanctum tokens. Learner requests use Sanctum's stateful session authentication and CSRF cookie. API base URLs are centralized in `frontend/src/shared/api.js`.

## API overview

Learner endpoints use `/api/user` and return JSON. Protected endpoints require an authenticated learner session. Admin endpoints use `/api/admin` and protected routes require a Sanctum token with the `admin` ability and an administrator account.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/user/login`, `/api/user/register`, `/api/user/logout` | Learner session authentication |
| GET | `/api/user/me`, `/api/user/profile`, `/api/user/progress`, `/api/user/shop` | Learner account data |
| GET | `/api/user/challenges`, `/api/user/challenges/{id}` | Challenge library and details |
| POST | `/api/user/challenges/generate`, `/api/user/challenges` | Draft generation and creation |
| POST | `/api/user/challenges/{id}/publish` | Publish an eligible learner challenge |
| POST | `/api/user/challenges/{id}/tasks/{task}/submissions` | Submit a task file for AI review |
| GET, POST | `/api/user/submissions/{id}`, `/api/user/submissions/{id}/evaluate` | Read or retry an AI evaluation |
| POST | `/api/user/coach/chat` | Chat with the local Ollama coach |
| GET | `/api/user/peer-evaluations` | Peer review slots, appointments, and criteria |
| POST, DELETE | `/api/user/peer-evaluations/slots` and `/slots/{id}` | Offer or remove review time |
| POST | `/api/user/peer-evaluations/slots/{id}/book` | Book a 15-minute review |
| POST | `/api/user/peer-evaluations/appointments/{id}/cancel` or `/complete` | Cancel or score a peer review |

The existing admin API includes `/me`, `/dashboard`, CRUD endpoints for users, challenges, appointments, and shop items, plus evaluations, reports, CSV export, and settings.

## Learning and review rules

Learner-created challenges begin as private drafts with a generated SVG cover and three ordered tasks. A learner submits one UTF-8 source file per task (HTML, CSS, JS, JSX, TS, TSX, Vue, JSON, or TXT; up to 2 MB). Tasks unlock in order. An AI score of 80 or higher awards 10 XP once for that task; every 100 lifetime XP advances the learner by one level. Learners can publish a challenge after completing every task and receiving three human scores of at least 80; the third passing review awards 5 coins.

Shop purchases deduct the listed coins or XP and add the item to the learner's collection. Themes and avatars can be equipped, and equipped themes apply across the learner interface.

Peer review booking transfers one evaluation point from learner to evaluator. The evaluator's point is held until the review is completed or cancelled. Appointment cancellation, available time windows, and review scoring continue to be enforced by Laravel. Review slots can be offered up to five days ahead, last 15 minutes to two hours, and are divided into 15-minute appointments.

## Local AI services

Challenge generation, code review, and the AI Coach use Vizra ADK with the configured local Ollama model. Set `OLLAMA_URL` and `OLLAMA_MODEL` in `backend/.env`. Screenshot-based challenge generation also needs a vision model configured with `OLLAMA_VISION_MODEL`. Generated covers are local SVG files. Ollama must be running and the selected models pulled before those features can complete.

## Checks

Run the frontend lint and production build from `frontend/`:

```powershell
npm run lint
npm run build
```

Run Laravel tests from `backend/` after creating the MySQL database `smart_coach_test` (or adjust the connection values in `phpunit.xml`):

```powershell
php artisan test
```
