# Clipping Agent frontend

React app for the [clipping-agent](../clipping-agent) API: add a video, choose from the suggested clips, render and download them.

```sh
npm install
npm run dev     # http://localhost:5173
```

Start the API first. Requests to `/api` are forwarded to `http://127.0.0.1:8000`; to use another address, copy `.env.example` to `.env` and change `API_URL`.

After an API route or schema changes, run `npm run api:types` to regenerate `src/api/schema.d.ts`. It reads the backend from `../clipping-agent`; set `BACKEND_DIR` if it is somewhere else.
