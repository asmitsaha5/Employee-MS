# Employee MS frontend

React 18 and Vite client for the Employee Management System. It includes employee self-service, management screens, the business dashboard, and the ML tools available to administrators and managers.

## Features

- Employee self-service for attendance, leave requests, profile, and settings.
- Employee and salary management, team attendance, leave review, dashboard, and ML tools for `ADMIN` and `MANAGER` accounts.
- Admin-only salary request review and employee deletion.
- JWT authentication; the token is kept in `sessionStorage` and cleared on logout or token expiry.
- Policy assistant for signed-in users. Attrition, promotion, invoice, and inventory predictions require `ADMIN` or `MANAGER` access.

## Run locally

Requires Node.js 18 or later. Start MySQL, the ML service, and the Spring backend as described in [`../backend/README.md`](../backend/README.md), then run:

```sh
npm ci
npm run dev
```

Vite prints the development URL, usually `http://localhost:5173`.

## Backend connection

The browser calls `http://localhost:8080` by default. Set `VITE_API_URL` in `frontend/.env` before starting Vite to use a different API URL. For a Docker image build, pass it as a build argument because Vite embeds the value in the static frontend bundle:

```sh
docker build --build-arg VITE_API_URL=https://api.example.com -t employee-ms-frontend .
```

For Docker Compose's local setup, the default browser API URL remains `http://localhost:8080`. Backend role checks remain authoritative; the frontend hides management navigation from employee accounts but does not grant permissions.

## ML interface notes

- Attrition and promotion values are entered manually. Selecting an employee fills only department and salary; the remaining HR fields are sample inputs because the employee record does not contain those model features.
- Invoice analysis uses the entered invoice values and the bundled training data.
- Demand forecasts use the bundled `ML/hr_ml_project/data/demand.csv` history for the selected store and item when no recent sales are supplied. They are not connected to the dashboard's product records.
- Prediction results are estimates for human review. The policy assistant needs indexed policy documents and a running Ollama model; missing dependencies are reported in its status.

See the [root README](../README.md) for the full Docker Compose setup and [`../backend/README.md`](../backend/README.md) for authentication and role setup.
