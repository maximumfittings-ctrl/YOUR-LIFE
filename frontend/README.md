# LIFE frontend

Node.js 22.14+ recommended. From this folder run `npm install` then `npm run dev`. Open http://localhost:5173. Start the backend separately. Optional: copy `.env.example` to `.env` to change the API proxy target.

`npm run typecheck` checks types; `npm run build` builds; `npm run preview` serves the build at http://localhost:4173 with the API proxy. For production hosting configure a reverse proxy for `/api`.
