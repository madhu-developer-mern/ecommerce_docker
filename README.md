# Ecommerce Microservices (file-backed)

This workspace contains small microservices that use local JSON files instead of a real database. Services:
- `auth-service` (port 4001)
- `home-service` (products, port 4002)
- `cart-service` (port 4003)
- `payment-service` (port 4004)
- `tracking-service` (port 4005)

Quick start (PowerShell):
```
# from repository root, in separate terminals run for each service:
cd auth-service; npm install; npm start
cd home-service; npm install; npm start
cd cart-service; npm install; npm start
cd payment-service; npm install; npm start
cd tracking-service; npm install; npm start
```

Frontend (static):
- Open `frontend/index.html` in a browser, or serve the `frontend/` folder with any static server. It now calls the services directly on ports 4001–4005 and auto-requests a demo token.

Demo login flow (no real DB):
- `auth-service` has three seeded users: `alice@example.com`, `bob@example.com`, `charlie@example.com` (passwords: `password123!`, `secret456!`, `letmein789!`).
- `POST /demo-token` issues a 90‑day JWT for a given email to speed up learning (do not enable in production).
- Other services still require `Authorization: Bearer <token>`.

Notes:
- All services share the same JWT secret `MY_SECRET_KEY` by default. For real deployments set `SECRET` in env.
- Data is stored in each service's `data` folder as `.json` files.
- Each service exposes `/health` for quick status checks.
