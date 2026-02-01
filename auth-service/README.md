# Auth Service

Endpoints:
- `POST /register` {name,email,password}
- `POST /login` {email,password}
- `GET /verify` (Authorization: Bearer <token>)

Start:
```
cd auth-service
npm install
npm start
```
