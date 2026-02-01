# Ecommerce Frontend (Minimal Static SPA)

Quick static frontend that talks to the microservices. Adjust `API_BASE` in `js/app.js` to point at your backend (for example `http://localhost:3000`).

Run locally (requires Node/npm):

```bash
npm install -g serve   # optional: install once globally
npm start              # runs: npx serve . -l 5173
```

Or serve with Python:

```bash
python -m http.server 5173
```

Open http://localhost:5173 in your browser.
