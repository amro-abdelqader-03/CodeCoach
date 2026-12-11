# Smart Coach API

This Laravel 12 application provides the REST API for the Smart Coach React frontend. It owns authentication, authorization, validation, database operations, uploads, reports, peer-review rules, and Ollama integrations. Application pages are served by React; Laravel has no Blade page templates.

See the [project README](../README.md) for local setup, the API route map, Sanctum configuration, and frontend build commands.

## Local backend setup

```powershell
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Configure `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, and `SANCTUM_STATEFUL_DOMAINS` for the React host. Challenge generation and review also require the configured local Ollama models.
