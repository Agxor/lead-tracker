# Lead Tracker

A full-stack web app for tracking clients, sponsors, and community partners through a simple outreach pipeline. Leads can be added, edited, deleted, searched, and filtered by status (**New**, **Contacted**, **Closed**).

**Live demo:** _add your Vercel URL here_
**API:** _add your Render URL here_

## Features

- **Create, edit, and delete** leads (name, type, status, contact, notes)
- **Filter by status** with tabs that show live counts, plus a **type filter** and **search** across name, contact, and notes
- **Change status directly in the table** with an inline dropdown
- **Select multiple leads and delete them in one action**
- **Pipeline summary bar** showing how many leads are New, Contacted, and Closed
- Email and phone contacts become clickable `mailto:` and `tel:` links
- **Private to each device:** every browser gets its own list of leads (see "How data is separated" below)
- Slide-over form for adding and editing, with validation on both client and server

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite |
| Backend | Node.js, Express |
| Database | MongoDB (Atlas), Mongoose |
| Hosting | Vercel (frontend), Render (API) |

## Project structure

```
lead-tracker/
├── client/                  React app (Vite)
│   ├── src/
│   │   ├── App.jsx          UI: header, filters, table, slide-over form
│   │   ├── api.js           fetch helpers for the API
│   │   └── styles.css
│   └── .env.example
├── server/                  Express API
│   ├── index.js             Mongoose model + routes
│   └── .env.example
└── README.md
```

## Getting started (local)

**Requirements:** Node.js 18 or newer, and a MongoDB database. The easiest option is a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster. A local MongoDB install also works.

### 1. Set up the database

With Atlas: create a free cluster, add a database user, allow your IP address under **Network Access**, then copy the connection string from **Connect, Drivers**. Put your database name (for example `lead-tracker`) before the `?`:

```
mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/lead-tracker?retryWrites=true&w=majority
```

### 2. Run the API

```bash
cd server
cp .env.example .env     # then edit .env and set MONGODB_URI
npm install
npm start                # http://localhost:4000
```

### 3. Run the React app

In a second terminal:

```bash
cd client
npm install
npm run dev              # http://localhost:5173
```

Open http://localhost:5173. In development, Vite forwards `/api` requests to the server on port 4000, so no extra configuration is needed.

## How data is separated

There are no accounts. On first visit, the app creates a random device id and keeps it in the browser's localStorage. It sends that id with every API request (`X-Device-Id` header), and the server stores it on each lead and only returns, edits, or deletes leads with a matching id.

- Each browser or device sees only its own leads, even though all data lives in one MongoDB database.
- Clearing browser data, using a private window, or switching browsers starts a fresh, empty list.
- This separates data but is not authentication. Anyone who obtains a device id could access that list, so do not store sensitive information.

## Environment variables

**server/.env**

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB connection string (defaults to a local MongoDB if unset) |
| `PORT` | Port for the API (default `4000`) |
| `CLIENT_ORIGIN` | Production only. Frontend URL allowed by CORS, no trailing slash. Separate several with commas. |

**client/.env.local** (production builds only)

| Variable | Description |
|---|---|
| `VITE_API_URL` | URL of the deployed API, no trailing slash |

Never commit `.env` files. They are listed in `.gitignore`.

## API

Base path: `/api/leads`

| Method | Route | Description |
|---|---|---|
| GET | `/api/leads` | List leads. Optional filters: `?status=New` and `?type=client` |
| POST | `/api/leads` | Create a lead |
| PUT | `/api/leads/:id` | Update a lead |
| DELETE | `/api/leads/:id` | Delete a lead |
| GET | `/health` | Health check |

**Lead fields**

| Field | Values |
|---|---|
| `name` | Required text |
| `type` | `client`, `sponsor`, or `partner` |
| `status` | `New`, `Contacted`, or `Closed` |
| `contact` | Email or phone (optional) |
| `notes` | Free text (optional) |

Invalid requests return a `400` with an `{ "error": "..." }` message. Unknown ids return `404`.

## Deployment

1. **Atlas:** under Network Access, allow `0.0.0.0/0` (Render's free servers do not have a fixed IP).
2. **API on Render:** new Web Service from this repo. Root directory `server`, build command `npm install`, start command `npm start`. Set `MONGODB_URI`.
3. **Frontend on Vercel:** import this repo with root directory `client`. Set `VITE_API_URL` to the Render URL.
4. **Connect them:** set `CLIENT_ORIGIN` on Render to the Vercel URL.

On Render's free plan the API goes to sleep after about 15 minutes without traffic, so the first request after a quiet period can take around a minute. Data is stored in Atlas and is not affected.

## Possible improvements

- User accounts and login
- Pagination and sortable columns
- Server-side search for large datasets
- Export leads to CSV
- Automated tests for the API routes