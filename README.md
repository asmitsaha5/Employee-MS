# Employee Management System

A full-stack Employee Management System built with React, Spring Boot, and MySQL. The application provides employee management, attendance tracking, leave management, salary requests, and business dashboard functionality, with an additional machine-learning integration layer.

## Overview

The Employee Management System is designed to simplify employee administration and provide a centralized platform for managing workforce operations.

The project consists of three main application layers:

- **Frontend:** React-based dashboard for interacting with the application.
- **Backend:** Spring Boot REST API responsible for business logic, authentication, and database operations.
- **Database:** MySQL for persistent application data.

An ML service is included under `ML/hr_ml_project` and is called by the backend for employee attrition prediction, promotion readiness, inventory forecasting, invoice fraud detection, and policy question answering.

## Features

### Employee Management
- Create, view, update, and manage employee records.
- Role-based access for administrators, managers, and employees.

### Attendance Management
- Employee check-in and check-out.
- Attendance record management.
- Personal attendance history.

### Leave Management
- Submit leave requests.
- View personal leave history.
- Approve or reject leave requests based on user permissions.

### Salary Management
- Create salary requests.
- Review and manage salary requests.
- Role-based approval permissions.

### Business Dashboard
- Revenue and sales summaries.
- Daily sales information.
- Product and inventory management.
- Stock estimates based on recorded sales data.
- Interactive charts and visualizations.

### User Account Management
- JWT-based authentication.
- User profiles and account settings.
- Password hashing using BCrypt.
- Dark mode and dashboard customization.

### Machine Learning Integration
The backend includes an integration layer designed to communicate with an external ML service for:
- Employee attrition prediction.
- Employee promotion readiness.
- Inventory reorder forecasting.
- Invoice fraud detection.
- HR policy question answering through a RAG interface.

The ML API trains compatible classifiers from the checked-in HR and invoice datasets when its saved Joblib artifacts cannot be loaded. Attrition and invoice outputs are estimates and should support human review, not make employment or payment decisions on their own. Policy Q&A currently reports when indexed policy context is unavailable rather than inventing an answer.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React 18, Vite, Recharts, Lucide React |
| Backend | Java 17, Spring Boot 3.3.5 |
| Security | Spring Security, JWT, BCrypt |
| Database | MySQL 8 |
| ORM | Spring Data JPA, Hibernate |
| ML integration | Python model artifacts, Joblib, ChromaDB assets |
| Containerization | Docker, Docker Compose |

## Project Structure

```text
Minor_Project_7_sem/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/employeems/
│   │   │   │   ├── attendance/
│   │   │   │   ├── auth/
│   │   │   │   ├── dashboard/
│   │   │   │   ├── employee/
│   │   │   │   ├── health/
│   │   │   │   ├── leave/
│   │   │   │   ├── ml/
│   │   │   │   ├── profile/
│   │   │   │   ├── salary/
│   │   │   │   ├── security/
│   │   │   │   ├── settings/
│   │   │   │   └── user/
│   │   │   └── resources/
│   │   └── test/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── pom.xml
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── Dockerfile
│   ├── package.json
│   └── README.md
│
├── ML/
│   └── hr_ml_project/
│       ├── api/
│       ├── attrition/
│       ├── data/
│       ├── forecast/
│       ├── fraud/
│       ├── models/
│       └── rag/
│
├── license
└── README.md
```

## Prerequisites

Choose one run method:

- **Docker Compose:** Docker Desktop with Compose, for the full application.
- **Local development:** JDK 17+, Maven 3.9+, Node.js 18+, and Docker Desktop for MySQL and the ML service.

## Run the full application with Docker Compose

From the repository root, start Docker Desktop, then run:

```powershell
cd backend
docker compose up --build -d
```

This starts MySQL, the Python ML service, Spring Boot backend, and React frontend. The first build can take several minutes. Check startup with:

```powershell
docker compose ps
docker compose logs -f ml-service backend frontend
```

Open the website at **http://localhost:5173**. The backend API is at `http://localhost:8080`; its health endpoint is `http://localhost:8080/api/health`. The ML service health endpoint is `http://localhost:8001/health`.

Stop the application from the `backend` directory with:

```powershell
docker compose down
```

To stop the services and delete the local database volume as well, use `docker compose down -v` (this permanently deletes the development database contents).

## Run services separately for development

Open separate terminal windows for each service. Start Docker Desktop first.

**1. Start MySQL and ML service** from `backend`:

```powershell
cd backend
docker compose up --build -d mysql ml-service
```

**2. Start Spring Boot** from another terminal:

```powershell
cd backend
mvn spring-boot:run
```

**3. Start React** from another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. By default, the frontend calls `http://localhost:8080`, and the local backend calls the ML service at `http://localhost:8001`. For a different backend URL, set `VITE_API_URL` in `frontend/.env` before starting Vite.

## Sign in and open the ML features

Register in the website, then promote the account to `ADMIN` in the development MySQL database if needed; public registration creates `EMPLOYEE` accounts. See [backend/README.md](backend/README.md#create-the-first-admin) for the exact SQL and database connection details. Sign in again after promotion. Open **AI & HR Intelligence** in the sidebar and choose Attrition & Promotion, Invoice Fraud Scanner, or Demand Forecast & Reorder. These prediction endpoints require an `ADMIN` or `MANAGER` account.

The Policy Assistant uses the checked-in Chroma index and Ollama's local `llama3.2` model. Install Ollama, run `ollama pull llama3.2`, and keep Ollama running while using the feature. Docker Compose connects the ML container to Ollama on the host. If health says there are no indexed documents, add approved `.txt` policies to `ML/hr_ml_project/rag/policies` and run `python -m rag.rag_assistant ingest` from `ML/hr_ml_project` with the ML requirements installed. The Attrition and Invoice scores are estimates and should be reviewed by a person.

By default, the frontend communicates with the backend at `http://localhost:8080`. The API URL can be configured using the `VITE_API_URL` environment variable.

## API Documentation

The backend exposes REST endpoints for authentication, employees, attendance, leave requests, salary requests, profiles, settings, dashboard data, products, and ML integration.

For detailed API endpoints, authentication requirements, role permissions, and database information, see:

**[Backend Documentation](backend/README.md)**

For frontend configuration and setup instructions, see:

**[Frontend Documentation](frontend/README.md)**

## Docker Deployment

The Compose file in `backend/docker-compose.yml` builds the frontend, Spring Boot API, and Python ML API, and starts MySQL. From the repository root, run:

```powershell
cd backend
docker compose up --build -d
```

The frontend is served by Nginx on port 5173. Its API URL is compiled into the frontend image; set `VITE_API_URL` before building if the browser should use a different backend URL. For local browser access, the default is `http://localhost:8080`.

Ollama is optional for the policy assistant only. On Docker Desktop, the ML container uses `host.docker.internal:11434`; the other prediction endpoints do not depend on Ollama. The bundled policy index may have no policy documents, in which case the assistant reports that it cannot answer until approved documents are ingested.

## Security Considerations

- Authentication uses JWT bearer tokens.
- Passwords are hashed using BCrypt.
- Access to application operations is controlled through role-based authorization.
- Production deployments should use environment-managed secrets, secure JWT signing keys, database migrations, and appropriate request protection.
- Never commit passwords, private keys, or environment files containing secrets.

## Contributing

Contributions, bug reports, and suggestions are welcome.

1. Create a branch for your changes.
2. Make your changes and test them.
3. Commit your changes with a descriptive commit message.
4. Push your branch and submit a pull request.

Please keep documentation accurate and update it whenever application functionality or configuration changes.

## License

See the [LICENSE](license) file for license information.
"# Employee-MS" 
