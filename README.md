# MTUN Deans Info

Monorepo with a Next.js web app and an Express/Prisma backend.

## Structure
- `web/` — Next.js App Router frontend
- `backend/` — Express + Prisma backend

## Quick start

1. Start Postgres (optional via Docker):
   - `docker-compose up -d`
2. Configure env:
   - `backend/.env` (already scaffolded)
3. Install deps:
   - `cd backend && npm install`
   - `cd ../web && npm install`
4. Prisma setup:
   - `cd ../backend`
   - `npx prisma generate`
   - `npx prisma migrate dev --name init` (optional if you add migrations)
5. Run backend:
   - `npm start` (serves on `http://localhost:4000`)
6. Run web:
   - `cd ../web && npm run dev` (serves on `http://localhost:3000`)

## API Base
Frontend expects API at `NEXT_PUBLIC_API_URL` (default `http://localhost:4000/api`).

