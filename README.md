# VidSEO

A full-stack YouTube SEO assistant. Upload a video and get an optimized **title**, **description**, and **tiered tags** (`Primary` and `Long-Tail`), each with a relevance score. Everything is saved to MongoDB so results can be revisited later.

<p align="center">
  <img src="docs/screenshot.png" alt="VidSEO: upload a video and get an optimized title, description and ranked SEO tags" width="600">
</p>

## Features

- Video upload via a React UI (handled server-side with Multer)
- AI-generated title, description, and tags using Google Gemini
- Tags split into `Primary` and `Long-Tail`, each with a `relevanceScore`
- Video metadata and generated SEO output stored in MongoDB
- Resilient AI calls: dynamic model discovery, retries, and fallback to another available model
- Uploaded files are cleaned up automatically if the AI step fails

## Tech Stack

| Layer    | Technology                                              |
| -------- | ------------------------------------------------------- |
| Frontend | React (Vite), Tailwind CSS                              |
| Backend  | Node.js, Express, Multer                                |
| Database | MongoDB Atlas, Mongoose                                 |
| AI       | Google GenAI SDK (`@google/genai`)                      |

## Project Structure

```
├── client/             # React + Tailwind frontend (upload UI & SEO results view)
├── server/
│   ├── models/
│   │   └── Video.js    # Mongoose schema for video metadata and SEO output
│   ├── uploads/        # Local uploaded files (gitignored)
│   ├── .env            # Backend environment variables (gitignored)
│   ├── package.json
│   └── server.js       # Express API, Multer config, MongoDB & Gemini logic
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- A MongoDB Atlas connection string
- A Google Gemini API key (from [Google AI Studio](https://aistudio.google.com/))

### 1. Configure the backend

Create `server/.env` with your own values:

```env
GEMINI_API_KEY=your_gemini_api_key
MONGO_URI=your_mongodb_connection_string
PORT=5000
```

> Variable names above are placeholders. Match them to whatever `server.js` actually reads.

### 2. Start the backend

```bash
cd server
npm install
node server.js
```

### 3. Start the frontend

```bash
cd client
npm install
npm run dev
```

Then open the local URL that Vite prints in the terminal.

## API Endpoints

| Method | Route         | Description                                                                                                                                      |
| ------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET    | `/`           | Health check. Returns `VidSEO Backend is running!`                                                                                               |
| POST   | `/api/upload` | Accepts `multipart/form-data` with a `file` field. Saves video metadata and `seoData` to MongoDB and returns the generated SEO fields. Removes the uploaded file if the AI call fails. |

## Roadmap

- [ ] **Tag rankings and rank potential:** estimated rank difficulty/opportunity scores alongside `relevanceScore`, and later, post-publish search rank tracking for target keywords
- [ ] **Video history and management:** endpoints and UI to list, inspect, copy, or delete previously analyzed uploads


