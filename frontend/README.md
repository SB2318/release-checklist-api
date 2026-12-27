# Release Checklist Web (Frontend)

Standalone React + Vite + TypeScript frontend for the Release Checklist GraphQL API.

> **Branch separation:**
> - Backend API lives on branch **`main`**.
> - Frontend web app lives on branch **`feat/frontend`**.

## Tech Stack

- React 19 + TypeScript
- Vite 6
- Apollo Client (`@apollo/client`) + GraphQL

## Project Structure

```text
.
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vercel.json
├── .env.example
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── vite-env.d.ts
    ├── graphql/
    │   └── releases.ts
    ├── lib/
    │   └── apollo.ts
    ├── styles/
    │   └── global.css
    └── types/
        └── release.ts
```

## Local Development

```bash
npm install
cp .env.example .env
```

Set the backend GraphQL endpoint in `.env`:

```env
VITE_GRAPHQL_URL=http://localhost:4000/graphql
```

Start the dev server:

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server |
| `npm run typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

## Vercel Deployment

1. Import this repository in Vercel and select the **`feat/frontend`** branch.
2. Framework Preset: **Vite** (Build command: `npm run build`, Output directory: `dist`).
3. Add environment variable:
   - `VITE_GRAPHQL_URL` = `https://YOUR-DOMAIN/graphql`
4. Ensure the backend's `CORS_ORIGIN` includes your Vercel domain (`https://<your-app>.vercel.app`).
5. Deploy. `vercel.json` is already configured for SPA client-side routing.
