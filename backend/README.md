# Employee MS — Simple Spring Boot Backend

This is a deliberately simple **single Spring Boot application** with separate service classes. It covers the screens in the provided Employee MS dashboard: employees, attendance, leave requests, salary requests, profile, settings, login and role-based access.

## Stack
- Java 17, Spring Boot 3.3, Spring Web
- Spring Security with stateless JWT bearer tokens
- BCrypt password hashing
- Spring Data JPA / Hibernate
- MySQL 8
- Python FastAPI ML service accessed through Spring's `RestClient`

## 1. Requirements
Install Java 17+, Maven 3.9+, Docker Desktop, and Postman (optional).

## 2. Start MySQL
From the project folder:
```bash
docker compose up -d mysql ml-service
```
This starts MySQL and the ML API without starting the Docker backend or frontend, so the backend can run locally in the next step. MySQL uses database `employee_ms`, user `employee_app`, password `employee123`, exposed on localhost:3307 (container port 3306). Ollama is optional and is needed only for the policy assistant.

If you already run MySQL locally, update `spring.datasource.*` in `src/main/resources/application.properties`.

## 3. Start the backend
```bash
mvn spring-boot:run
```
Check `http://localhost:8080/api/health`.

Hibernate creates/updates tables automatically (`ddl-auto=update`) on first startup. This is convenient for the local project; use versioned migrations before deploying or sharing a production database.

## 4. Register and login
Register users (new accounts always receive the EMPLOYEE role):
```http
POST http://localhost:8080/api/auth/register
Content-Type: application/json

{"fullName":"Arif Rahman","email":"arif@company.com","password":"Use-A-Long-Password-1","phone":"+91 9876543210","department":"General"}
```
Then login:
```http
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{"email":"arif@company.com","password":"Use-A-Long-Password-1"}
```
Copy `token` from response. For protected endpoints set:
`Authorization: Bearer <token>`

### Create the first ADMIN
For security, public registration cannot choose its own role. After registering, promote the first user directly in MySQL:
```sql
USE employee_ms;
UPDATE users SET role='ADMIN' WHERE email='arif@company.com';
```
With Compose, open the SQL prompt using `docker compose exec mysql mysql -uroot -proot123 employee_ms`, then run the update. Sign out and in again to refresh the role shown by the frontend. The backend reads the current role from the user record for each authenticated request, so role changes also take effect for existing tokens. Never expose a public endpoint that lets users set their own role. Fresh databases do not get a default admin account. On startup, the backend also disables the exact legacy `admin@company.com` / `Admin@12345` demo account created by older versions.

## 5. Role permissions
- `ADMIN`: full access; can delete employees and approve/reject salary requests.
- `MANAGER`: create/update employees, view attendance and leave requests, approve/reject leave, create salary requests.
- `EMPLOYEE`: authenticated user can check in/out and create a leave request.
- Public: register, login, health.

Note: This is a learning project. Before production, add audit logs, rate limiting, external secret management, and versioned database migrations. Employee attendance and leave self-service resolve the employee from the signed-in account.

## 6. API endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health |
| POST | `/api/auth/register` | Public | Register EMPLOYEE |
| POST | `/api/auth/login` | Public | Login and receive JWT |
| GET | `/api/employees` | ADMIN, MANAGER | List employee records |
| GET | `/api/employees/mine` | Authenticated | View own employee record |
| POST | `/api/employees` | ADMIN, MANAGER | Create employee |
| PUT | `/api/employees/{id}` | ADMIN, MANAGER | Update employee |
| DELETE | `/api/employees/{id}` | ADMIN | Delete employee |
| GET | `/api/attendance` | ADMIN, MANAGER | Today's attendance |
| GET | `/api/attendance/mine` | Authenticated | Signed-in employee's attendance for today |
| POST | `/api/attendance/check-in` | Authenticated | Check in as the signed-in employee |
| POST | `/api/attendance/check-out` | Authenticated | Check out as the signed-in employee |
| GET | `/api/leaves` | ADMIN, MANAGER | List leave requests |
| GET | `/api/leaves/mine` | Authenticated | List the signed-in employee's requests |
| POST | `/api/leaves` | Authenticated | Submit a request for the signed-in employee |
| PATCH | `/api/leaves/{id}/review` | ADMIN, MANAGER | Approve/reject leave |
| GET | `/api/salary-requests` | ADMIN, MANAGER | List salary requests |
| POST | `/api/salary-requests` | ADMIN, MANAGER | Create salary request |
| PATCH | `/api/salary-requests/{id}/review` | ADMIN | Approve/reject salary request |
| GET | `/api/profile` | Authenticated | View own profile |
| PUT | `/api/profile` | Authenticated | Update own profile |
| GET | `/api/settings` | Authenticated | Get preferences |
| PUT | `/api/settings` | Authenticated | Update preferences |
| GET | `/api/dashboard/summary` | ADMIN, MANAGER | Recorded sales, product, and inventory summary |
| GET | `/api/sales/daily?from=2026-10-01&to=2026-10-29` | ADMIN, MANAGER | Daily recorded revenue, orders, and cost of goods |
| POST | `/api/sales/daily` | ADMIN, MANAGER | Create or replace a day's sales totals |
| GET | `/api/products` | ADMIN, MANAGER | Active products, prices, stock, and average daily sales |
| POST | `/api/products` | ADMIN, MANAGER | Add a product |
| PUT | `/api/products/{id}` | ADMIN, MANAGER | Update product price, stock, and demand inputs |

### ML API routes

The Spring API proxies requests to the Python service at `ML_SERVICE_URL` (default `http://localhost:8001`; Compose sets it to `http://ml-service:8001`). All routes require a signed-in account. Prediction routes are limited to `ADMIN` and `MANAGER`; the policy assistant is available to any signed-in user.

| Method | Backend endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/ml/health` | Authenticated | ML and policy assistant status |
| POST | `/api/ml/rag/ask` | Authenticated | Ask a question against indexed policy documents |
| POST | `/api/ml/attrition/predict` | ADMIN, MANAGER | Estimate attrition from supplied HR features |
| POST | `/api/ml/promotion-readiness` | ADMIN, MANAGER | Calculate a transparent promotion readiness score |
| POST | `/api/ml/fraud/invoice` | ADMIN, MANAGER | Estimate invoice risk and list rule flags |
| POST | `/api/ml/forecast/reorder` | ADMIN, MANAGER | Forecast demand using supplied sales or bundled sample history |

The ML service and dashboard inventory are separate prototypes: the demand forecast uses `ML/hr_ml_project/data/demand.csv` by store and item when no recent sales are supplied, and does not read the backend product table. Attrition and fraud outputs are estimates for human review.

### Example payloads
Employee:
```json
{"name":"Priya Sharma","email":"priya@company.com","department":"Sales","jobTitle":"Sales Executive","status":"Active"}
```
Attendance (the server resolves the employee from the bearer token):
```json
POST /api/attendance/check-in
```
Leave:
```json
{"startDate":"2026-11-01","endDate":"2026-11-02","leaveType":"Casual leave","reason":"Personal work"}
```
Review leave:
```json
{"status":"APPROVED"}
```
Salary request:
```json
{"employeeId":1,"requestedBy":"Maya Sen","currentSalary":32000,"requestedSalary":38000,"reason":"Performance review"}
```
Update settings:
```json
{"emailAlerts":true,"leaveAlerts":true,"salaryAlerts":false,"compact":false,"darkMode":true}
```

Record daily sales (repeating a date updates that day's totals):
```json
{"date":"2026-10-29","revenue":76450,"orders":142,"costOfGoods":51760}
```

Add a product and its current stock and average daily units sold:
```json
{"name":"Laptop","price":58999,"previousPrice":57999,"stock":42,"averageDailyUnitsSold":4,"active":true}
```

The dashboard shows recorded daily sales for the latest seven calendar days. Product importance is calculated from average daily units sold. Tomorrow's stock is a simple estimate (`current stock - average daily units sold`, floored at zero); the price panel compares the current price with the previous recorded price. These are transparent basic estimates, not predictive analytics. The email reply scheduler remains a UI placeholder because no email provider is configured.

## 7. Database tables
JPA creates: `users`, `employees`, `attendance_records`, `leave_requests`, `salary_requests`, `user_settings`, `daily_sales`, and `products`. Each registered user is linked to one employee record. Registration links an existing employee with the same email or creates one; login links or creates a profile for older accounts. Attendance and leave self-service endpoints resolve the employee from the authenticated account. Each domain has its own entity, repository and service/controller where appropriate.

## 8. Connect the React frontend
Run React on `http://localhost:5173`. The client calls `http://localhost:8080` by default, keeps the JWT in `sessionStorage`, and sends `Authorization: Bearer <token>` for protected requests. Do not store passwords in local storage. CORS is configured for the Vite development URL.

## 9. Troubleshooting
- MySQL connection refused: check `docker compose ps` and port 3307 on the host.
- Access denied: make sure datasource username/password match compose config.
- 401: login again and send the token as `Authorization: Bearer ...`.
- 403: the authenticated user's role does not have permission.
- If you change the JWT secret, existing tokens become invalid.

## 10. Verify backend completion

Use these checks to confirm the main open items before calling the backend complete. Run commands from `backend` unless a step says otherwise.

### 1. Tests and frontend/backend integration

Run the automated service tests:

```bash
mvn test
```

Maven should finish with `BUILD SUCCESS`; review the test summary for failures. The current tests cover leave validation/review and salary employee-reference/state rules. They do not by themselves prove that the API, MySQL, and browser frontend work together.

For a local end-to-end check:

1. Start MySQL and ML with `docker compose up -d mysql ml-service`, then start Spring Boot with `mvn spring-boot:run`.
2. Confirm `GET http://localhost:8080/api/health` returns status `UP`.
3. Start the frontend as described in [`../frontend/README.md`](../frontend/README.md), register a user, then sign in. Confirm the dashboard loads and the browser does not show failed API requests in Developer Tools → Network.
4. Exercise the role-specific workflows: an employee submits leave and checks attendance; an admin/manager reviews leave and creates a salary request; an admin reviews the salary request. Reload the page to confirm persisted changes come back from the API.
5. Sign out and confirm protected data is no longer accessible until signing in again. Use a fresh or disposable local database for this check.

### 2. Check request validation

Use Postman or another HTTP client with a valid bearer token. For endpoints that accept JSON bodies, try a valid request, then repeat with a required value missing or invalid (for example, a leave whose end date is before its start date, or a salary request with a nonexistent employee ID). Check that the API rejects bad input with a 4xx response and a useful error message, and that it does not save a record.

The global exception handler maps validation errors to `400` and state conflicts to `409`, but that does not mean every request field currently has validation rules. If a bad employee/product/profile payload is accepted, record it as a validation gap; add field constraints and `@Valid` at the request boundary, then add a regression test. Do not use a production database for invalid-input probes.

### 3. Check dashboard data

Sign in as an ADMIN or MANAGER and use Postman with `Authorization: Bearer <token>`:

1. `POST /api/sales/daily` with `{"date":"2026-11-01","revenue":76450,"orders":142,"costOfGoods":51760}`.
2. `POST /api/products` with `{"name":"Laptop","price":58999,"previousPrice":57999,"stock":42,"averageDailyUnitsSold":4,"active":true}`.
3. Call `GET /api/dashboard/summary` and confirm the response reflects the recorded sales/products. Call `GET /api/sales/daily?from=2026-11-01&to=2026-11-01` and `GET /api/products` to inspect the source rows.
4. Refresh the dashboard in the frontend and confirm the chart/cards update from those API values. Repeat a sales POST for the same date with changed totals; it should replace that day's totals, as documented above.

Use a disposable development database or unique test dates/product names, since these requests write persistent data. The stock forecast is a simple estimate from current stock and average daily sales, not a predictive model. The email reply scheduler is still a UI placeholder.

## 11. Deployment notes

This is a learning project configuration. Before deploying, replace the development JWT secret with a secret supplied outside source control, use versioned database migrations instead of `ddl-auto=update`, and add operational protections such as audit logs and rate limiting.
