# Dongne Chaeum

## Deployment

- Container deployment guide: `docs/deployment.md`
- Production compose file: `docker-compose.prod.yml`
- Frontend production port: `8080`
- Backend production port: `8000`
- Frontend API endpoint is set with `VITE_API_BASE_URL`
- Backend allowed frontend domains are set with `ALLOW_ORIGINS`

## Backend

- Run tests:
  - `python -m unittest discover -s backend/tests -q`
- Start local servers:
  - `powershell -ExecutionPolicy Bypass -File .\scripts\start-dev.ps1`
- Stop local servers:
  - `powershell -ExecutionPolicy Bypass -File .\scripts\stop-dev.ps1`
- Supabase database:
  - Set the project root `.env` using `.env.example`
  - Use a Supabase Postgres connection string in `DATABASE_URL`
  - Set `AUTO_SEED_SAMPLE_DATA=false` for the Supabase database
  - Set `LOCAL_AUTH_SECRET` before production deployment
- Public data setup:
  - Put source files under `backend/data_sources`
  - Supported default names include:
    - `buildings.json` / `buildings.csv` / `building_register.csv`
    - `stores.json` / `stores.csv` / `store_information.csv`
    - `closure_history.json` / `closure_history.csv`
    - `population.json` / `population.csv` / `population_flow.csv`
    - `rental_listings.json` / `rental_listings.csv` / `rental_listing.csv`
  - Optional env vars:
    - `SOURCE_DATA_DIR`
    - `PUBLIC_DATA_PORTAL_BASE_URL`
    - `PUBLIC_DATA_API_KEY`

## Frontend

- Install packages:
  - `cd frontend`
  - `.\npmw.cmd install`
- Local frontend-backend connection:
  - With the backend running on `127.0.0.1:8000`, the Vite dev server proxies API calls automatically.
  - For another backend host, set `frontend/.env` with `VITE_API_BASE_URL=http://your-backend-host`.
- Login and signup:
  - The frontend uses the backend `/auth/signup` and `/auth/login` routes.
  - Supabase is no longer the required sign-up approval path.
- Map provider setup:
  - The vacancy map reads tile settings from `frontend/.env`.
  - Default local behavior uses OpenStreetMap so the map still works before an API key is issued.
  - If you set `VITE_VWORLD_API_KEY`, the map switches to the official VWorld WMTS background automatically.
  - `VITE_VWORLD_LAYER` supports `Base`, `white`, `midnight`, `Hybrid`, `Satellite`.
  - The public-data page `data.go.kr/data/15101109/openapi.do` is a desktop 3D API, so the web map now uses the official VWorld WMTS/2D route instead.
- Build:
  - `cd frontend`
  - `.\npmw.cmd run build`
- PowerShell note:
  - If `npm` is blocked by the Windows script policy, use `.\npmw.cmd ...` inside `frontend`.
  - If you stay at the project root, use `.\npmw.cmd --prefix frontend ...`.

## Supabase Notes

- Full setup guide: `docs/supabase_setup.md`
- Backend app data and user profile rows can live in the same Supabase Postgres database.
- Supabase is optional for profile/data storage, not required for sign-up approval.
- `SUPABASE_ALLOWED_EMAILS` and `SUPABASE_ALLOWED_PROVIDERS` are optional.
- For low-cost AI learning storage, add `supabase/007_ai_learning_tables.sql` and keep raw chat logs on a shorter retention window than curated training examples.

## Cloudflare Free Notes

- Setup guide: `docs/cloudflare_free_setup.md`
- Recommended production split:
  - Frontend on `app.<your-domain>`
  - Backend on `api.<your-domain>`
- Set `ALLOW_ORIGINS` to the real frontend domain instead of localhost.

## Main Routes

- `GET /health`
- `GET /vacancies`
- `GET /district-stats/{districtCode}`
- `POST /simulation/run`
- `POST /prediction/vacancy-rate`
- `GET /data-status`
- `POST /ai-learning/sessions`
- `POST /ai-learning/sessions/{sessionId}/messages`
- `POST /ai-learning/messages/{messageId}/feedback`
- `GET /ai-learning/memory`
- `POST /jobs/import-source`
- `POST /jobs/update-vacancies`
- `GET /jobs/refresh-logs`
- `GET /admin/overview`
