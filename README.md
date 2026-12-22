# between

**between** is a place to read and share thoughtful writing. It started as a full-stack blog project and grew into a small publishing space with reader and writer accounts, drafts, profiles, and a simple Markdown editor.

The idea behind the interface is straightforward: make it comfortable to spend time with a story, and keep the tools for writing easy to find.

**Live site:** [blogs-eight-lyart.vercel.app](https://blogs-eight-lyart.vercel.app)

## What you can do

- Browse published stories, search by title or writer, and filter by tags.
- Create an account, sign in, and edit your profile.
- Write in Markdown, preview your work, and save drafts before publishing.
- Edit or remove your own stories.
- Like and bookmark stories, and join the conversation with comments.
- Add profile and cover images. Images are stored in Vercel Blob.

## Built with

The frontend uses React, Vite, React Router, and CSS. The API is an Express app backed by MongoDB and Mongoose. It runs locally as a Node server and is also exposed as a Vercel function for the hosted app.

Passwords are stored as salted scrypt hashes. Sign-in uses a signed, HTTP-only session cookie. Story ownership is checked by the API.

## Run it locally

You’ll need Node.js and a MongoDB database. MongoDB Atlas works well; a local MongoDB instance is fine too.

### 1. Configure the backend

From the project folder:

```sh
cd react-node-proj/backend
npm install
```

Create a local `.env` file from the example:

**PowerShell**
```powershell
Copy-Item .env.example .env
```

**macOS or Linux**
```sh
cp .env.example .env
```

Add your MongoDB connection string to `MONGO_URI` and set `JWT_SECRET` to a private random value at least 32 characters long. Keep `.env` out of Git. `FRONTEND_ORIGIN` is already set up for the local Vite address in the example.

Start the API:

```sh
npm start
```

It listens on port 8080 by default.

### 2. Start the frontend

In a second terminal:

```sh
cd react-node-proj/frontend
npm install
npm run dev
```

Open the local address Vite prints, usually [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the local backend on port 8080.

If you want a few sample stories in an empty database, run `npm run seed` from `react-node-proj/backend`. The seed script leaves an existing blog collection alone.

## Deploying on Vercel

The Vercel project uses `react-node-proj` as its root directory. Set these environment variables in the Vercel project settings:

- `MONGO_URI` — MongoDB connection string.
- `JWT_SECRET` — private random value with at least 32 characters.
- `BLOB_READ_WRITE_TOKEN` — needed for cover and avatar uploads.

Deployments are connected to the GitHub repository, so changes pushed to the production branch are deployed by Vercel. Don’t commit database credentials, session secrets, or Blob tokens.

## Project layout

```text
react-node-proj/
├── api/          Vercel API entry point
├── backend/      Express routes, auth, MongoDB models, and seed data
├── frontend/     React application
└── vercel.json   Vercel routing and function configuration
```

## A note on the project

This is an ongoing learning project. The best next improvements will come from people using it: clearer discovery, more accessible writing tools, and thoughtful ways to support writers and readers.
