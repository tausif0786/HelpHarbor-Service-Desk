# HelpHarbor Service Desk

A full-stack employee service desk application for managing IT, HR, and Facility support requests through a centralized platform.

HelpHarbor enables employees to raise and track service requests while allowing support teams to review, assign, prioritize, and resolve requests with SLA monitoring and activity tracking.

## Project Overview

HelpHarbor Service Desk is developed as a full-stack web application based on the Arrowstack Project 2 brief.

The application provides role-based access, request management, operational dashboards, SLA tracking, and activity logs to simplify internal employee support operations.

## Screenshots

### Login Page
![HelpHarbor Login](docs/screenshots/01-login.png)

### Admin Dashboard
![Admin Dashboard](docs/screenshots/02-admin-dashboard.png)

### Service Team
![Service Team](docs/screenshots/03-service-team.png)

### Activity Trail
![Activity Trail](docs/screenshots/04-activity-trail.png)

### Request Queue
![Request Queue](docs/screenshots/05-request-queue.png)

### Request Details
![Request Details](docs/screenshots/06-request-details.png)

### Employee Dashboard
![Employee Dashboard](docs/screenshots/07-employee-dashboard.png)

### Employee My Requests
![Employee My Requests](docs/screenshots/08-employee-my-requests.png)

### Employee Request Details
![Employee Request Details](docs/screenshots/09-employee-request-details.png)

## Key Features

- **Role-Based Authentication:** Separate access for Employees, Agents, and Administrators.
- **Service Request Management:** Create and manage IT, HR, and Facility requests.
- **Request Assignment:** Support agents can review and assign requests.
- **Priority Management:** Handle Critical, High, Medium, and Low priority requests.
- **SLA Monitoring:** Track request deadlines and identify overdue requests.
- **Operational Dashboard:** View request volume, status distribution, and SLA performance.
- **Comments and Activity Logs:** Maintain request discussions and action history.
- **Input Validation:** Validate request data and enforce ownership and role permissions.
- **Database Migrations:** Manage database schema changes through SQL migrations.
- **Persistent Navigation:** Restore the current page and request details after refresh.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express.js |
| Database | MySQL |
| Authentication | JSON Web Token (JWT) |
| Password Hashing | bcryptjs |
| Validation | Zod |
| Security | Helmet, CORS, Express Rate Limit |
| API Communication | REST API |

**Database note:** The project brief recommends PostgreSQL. MySQL has been used as a documented relational database alternative.

## Project Structure

```text
HelpHarbor-Service-Desk/
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── style.css
│   ├── index.html
│   └── package.json
├── server/
│   ├── migrations/
│   │   └── 001_initial.sql
│   ├── src/
│   │   ├── config.js
│   │   ├── db.js
│   │   ├── index.js
│   │   ├── migrate.js
│   │   └── seed.js
│   ├── .env.example
│   └── package.json
├── docs/
│   ├── screenshots/
│   ├── REQUIREMENTS.md
│   ├── TEST_PLAN.md
│   ├── ARCHITECTURE.md
│   └── DEMO_SCRIPT.md
├── evidence/
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js 20 or later
- npm
- MySQL 8 or later
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/tausif0786/HelpHarbor-Service-Desk.git
cd HelpHarbor-Service-Desk
```

### 2. Install Dependencies

Run these commands from the project root:

```bash
npm install
npm install --prefix server
npm install --prefix client
```

### 3. Configure Environment Variables

For Windows PowerShell:

```powershell
Copy-Item server/.env.example server/.env
```

Open `server/.env` and configure:

- MySQL database credentials.
- A strong JWT secret of at least 32 characters.
- All 10 `DEMO_*_PASSWORD` environment variables.

Use unique, strong passwords for local demo accounts.

Never commit your actual `.env` file or publish passwords and JWT secrets.

### 4. Create the Database

Create a MySQL database named:

```sql
CREATE DATABASE employee_service_desk;
```

Make sure the database name and credentials match your `server/.env` configuration.

### 5. Run Database Migrations

From the project root:

```bash
npm run migrate
```

This creates the required database tables and tracks applied migrations.

### 6. Seed Demo Data

Run:

```bash
npm run seed
```

This creates or updates the 10 demo user accounts and inserts sample service requests when the requests table is empty.

**Important:** Running the seed script updates the demo users' password hashes using the values configured in `server/.env`.

### 7. Start the Application

Run:

```bash
npm run dev
```

Open the frontend:

```text
http://localhost:5173
```

If port 5173 is already occupied, Vite may automatically select another available port, such as 5174. Use the URL displayed in your terminal.

## User Roles and Permissions

| Role | Permissions |
|---|---|
| Employee | Create requests, view own requests, and add comments |
| Agent | View requests, assign and update requests, and add comments |
| Admin | All agent permissions plus user and dashboard-level operational access |

## SLA Configuration

Default SLA targets are configured by priority in `server/src/config.js`.

| Priority | SLA Target |
|---|---:|
| Critical | 4 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

SLA due dates are calculated when a request is created.

**Note:** This implementation uses elapsed hours, not business hours or holiday calendars.

## Database Design

The initial SQL migration creates the following tables:

- `users`
- `service_requests`
- `request_comments`
- `activity_logs`

Foreign keys and indexes are included to support relational integrity and data access.

The migration runner tracks applied migrations in `schema_migrations`.

## API Overview

The backend exposes REST API endpoints for:

| Module | Endpoint examples |
|---|---|
| Authentication | `/api/auth/login`, `/api/auth/me` |
| Dashboard | `/api/dashboard` |
| Requests | `/api/requests` |
| Request Details | `/api/requests/:id` |
| Comments | `/api/requests/:id/comments` |
| Users | `/api/users` |
| Activity | `/api/activity` |
| Health | `/api/health` |

## Validation and Security

The application includes:

- JWT-based authentication.
- Password hashing with bcryptjs.
- Role-based access checks.
- Request ownership validation.
- Input validation using Zod.
- Parameterized SQL queries.
- Security headers using Helmet.
- Rate limiting.
- Environment-based configuration.
- Activity logging for important request actions.

## Testing

Manual test cases and expected application behaviour are documented in:

`docs/TEST_PLAN.md`

Supporting documentation:

- Requirements: `docs/REQUIREMENTS.md`
- Architecture: `docs/ARCHITECTURE.md`
- Demo walkthrough: `docs/DEMO_SCRIPT.md`

The test plan distinguishes Passed and Pending scenarios. A feature should only be reported as tested after its expected behaviour has been verified.

## Known Limitations

- SLA calculations use elapsed hours rather than business hours.
- Email notifications are not implemented.
- File attachments are not implemented.
- External identity provider integration is not implemented.
- External ticketing system integrations are not implemented.
- Priority filtering is not claimed as an implemented feature.
- Production deployment requires managed MySQL, HTTPS, secure secrets, backups, and monitoring.

## Future Improvements

- Email notifications for request updates.
- File attachment support.
- Business-hours SLA calculations.
- External identity provider integration.
- Advanced analytics and reporting.
- Automated testing.
- Additional request filtering capabilities.

## Project Status

Developed as a full-stack service desk project based on the Arrowstack Project 2 brief.

The project includes frontend, backend, database migrations, demo seed data, and supporting documentation.

## License

No open-source license has been added yet. All rights remain with the project owner unless a license is added.