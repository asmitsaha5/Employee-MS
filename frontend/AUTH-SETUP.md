# Frontend authentication setup

1. Start MySQL and the ML API with `docker compose up -d mysql ml-service` from `backend`.
2. Start Spring Boot with `mvn spring-boot:run` from `backend`.
3. Install frontend dependencies with `npm ci` and run `npm run dev` from `frontend`.
4. Open the Vite URL, usually `http://localhost:5173`.

The form calls `POST /api/auth/login` and `POST /api/auth/register`. Public registration always creates an `EMPLOYEE`; it does not expose a role selector or administrator credentials. To create the first admin for local development, register an account and promote it in MySQL as described in [`../backend/README.md`](../backend/README.md#create-the-first-admin).

Successful login stores the JWT in `sessionStorage`; logout and token expiry clear it. Employees can access their own attendance, leave, profile, settings, and the policy assistant. Management screens and prediction tools are shown to administrators and managers, with permissions enforced by the backend as well.

The frontend calls `http://localhost:8080` by default. Set `VITE_API_URL` in `frontend/.env` before starting Vite to use a different backend URL.
