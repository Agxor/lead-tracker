# Lead Tracker

A small full-stack CRUD app for tracking clients, sponsors, and community partners by status (New, Contacted, Closed).

**Stack:** React (Vite) · Node + Express · SQLite (built-in `node:sqlite`, needs Node 22.5+)

## Run it

Open two terminals.

```bash
# Terminal 1: API on http://localhost:4000
cd server
npm install
npm start

# Terminal 2: React app on http://localhost:5173
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

## API

| Method | Route | What it does |
|---|---|---|
| GET | /api/leads?status=New | List leads, optionally filtered by status and/or type |
| POST | /api/leads | Create a lead |
| PUT | /api/leads/:id | Update a lead |
| DELETE | /api/leads/:id | Delete a lead |

## Structure

```
server/index.js      Express routes + SQLite table
client/src/App.jsx   Form, table, status filter
client/src/api.js    fetch helpers
client/src/styles.css
```
