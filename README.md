# Frame

Frame is a frontend-first Roblox coding workspace with a premium desktop-style chat interface and a small backend proxy for DeepSeek.

## Requirements

- Node.js 20+
- A DeepSeek API key in `server/.env`

## Local setup

1. Install dependencies:

```bash
npm install
```

2. Create `server/.env`:

```bash
DEEPSEEK_API_KEY=your_key_here
PORT=8787
```

3. Start the app:

```bash
npm run dev
```

The frontend runs on `http://localhost:5173` and proxies API requests to the backend on `http://localhost:8787`.

## Production build

```bash
npm run build
```
