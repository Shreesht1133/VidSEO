# VidSEO

Full-stack YouTube SEO assistant built with Node.js, Express, Multer, MongoDB (Mongoose), and the Google GenAI SDK (`@google/genai`), paired with a React and Tailwind CSS frontend client. It handles video uploads, stores metadata and generated SEO output in MongoDB, and produces titles, descriptions, and tiered tags (`Primary` and `Long-Tail` with relevance scores).

## Tech Stack
- **Frontend (`client/`):** React (Vite), Tailwind CSS
- **Backend (`server/`):** Node.js, Express, Multer
- **Database:** MongoDB Atlas + Mongoose
- **AI:** `@google/genai` (dynamic model discovery with retry and fallback)

## Project Structure
```text
├── client/             # React + Tailwind frontend (upload UI & SEO results view)
├── server/
│   ├── models/
│   │   └── Video.js    # Mongoose schema for video metadata and SEO output
│   ├── uploads/        # Local directory for uploaded files (gitignored)
│   ├── .env            # Backend environment variables (gitignored)
│   ├── package.json
│   └── server.js       # Express API, Multer config, MongoDB & Gemini logic
├── .gitignore
└── README.md

Setup & Run
1. Start the Backend
Bash
cd server
npm install
node server.js
2. Start the Frontend
Bash
cd client
npm install
npm run dev


API Endpoints
GET / — Health check (VidSEO Backend is running!).
POST /api/upload — Accepts multipart/form-data with field file, saves video metadata and seoData to MongoDB, returns generated SEO fields, and cleans up orphaned files on AI failure.


## Future Roadmap
- **SEO Tag Rankings & Rank Potential:** Add ranking insights for generated tags—starting with estimated rank difficulty/opportunity scores alongside `relevanceScore`, and later exploring post-publish search rank tracking for target keywords.
- **Video History & Management:** Add endpoints and UI views to list, inspect, copy, or delete previously analyzed uploads stored in MongoDB.