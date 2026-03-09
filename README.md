# Article Explainer (Chrome Extension MVP)

A minimal, portfolio-ready MVP with:
- **Chrome Extension (Manifest V3 + React + TypeScript)**
- **Node + Express backend** using **OpenAI API**

## Features

1. Summarize current article page in Chinese
2. Explain highlighted text in simple Chinese
3. Readable article extraction via `@mozilla/readability`
4. Fallback to `document.body.innerText`
5. Loading and error states in popup UI

## Project Structure

- `/extension` - Chrome extension (MV3, React, TypeScript)
- `/server` - Express API server (TypeScript)
- `/.env.example` - environment template

## Local Setup

## 1) Configure env

Create `.env` in project root:

```bash
cp .env.example .env
```

Fill in your key:

```env
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-4.1-mini
PORT=3002
```

## 2) Run backend

```bash
cd server
npm install
npm run dev
```

Server runs at `http://localhost:3002`.

## 3) Build extension

```bash
cd ../extension
npm install
npm run build
```

Build output will be in `extension/dist`.

## 4) Load extension in Chrome

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked**
4. Select `extension/dist`

## Usage

- Open any article page, then click extension popup and use **文章总结**.
- Highlight any text on a page, then use **划词解释**.

## Notes

- This MVP uses a local backend for API key safety.
- If extraction fails on some pages, extension falls back to `document.body.innerText`.
