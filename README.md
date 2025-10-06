
# Live Polling System

A full-stack live polling app with two personas: Teacher and Student. Built with Express + Socket.io (server) and React + Vite (client).

## Features
- Teacher: create timed polls (5–600s), see live results, close polls, view last 10 polls, kick participants.
- Student: join with a name (per-tab), answer once, see live results after submitting.
- Live chat (teacher & students).
- New question allowed only when none active or everyone answered.

## Monorepo structure
```
live-polling-system/
  server/   # Express + Socket.io
  client/   # React + Vite
```

## Quick start (local)

### 1) Server
```
cd server
npm install
npm run start
# runs on http://localhost:4000
```

### 2) Client
```
cd ../client
npm install
# point client to server via env (optional if local):
echo "VITE_SERVER_URL=http://localhost:4000" > .env
npm run dev
# open the printed URL (default http://localhost:5173)
```

Open two tabs: one as *Teacher*, others as *Student*.

## Deployment

### Render (server)
- Create a new Web Service, Node 20+.
- Build command: `npm install`
- Start command: `node index.js`
- Expose port 4000.
- Add CORS origin for the client URL.

### Vercel/Netlify (client)
- `npm install && npm run build`
- Set env `VITE_SERVER_URL` to your server URL
- Output directory: `dist/`

## Notes
- Data is in-memory (no DB). Poll history is not persisted beyond running server, as per the assignment.
- The UI follows the provided Figma guidelines but keeps styles minimal and clean.

