# System Architecture - HelpHarbor Service Desk

## 1. Architecture Overview

HelpHarbor Service Desk follows a client-server architecture.

- **Frontend:** React with Vite provides the single-page user interface.
- **Backend:** Node.js with Express provides REST API endpoints and application logic.
- **Authentication:** JWT-based authentication identifies logged-in users.
- **Authorization:** Role-based access control restricts operations according to user roles.
- **Validation:** Zod validates incoming API data.
- **Database:** MySQL stores users, service requests, comments, activity records and migration history.

## 2. Application Layers

### Frontend Layer

The React/Vite client:
- Provides the user interface for employees, agents and administrators.
- Sends HTTP requests to backend REST API endpoints.
- Displays request information, dashboard data, comments and activity information.
- Uses authentication tokens when communicating with protected API endpoints.

### Backend Layer

The Express API:
- Handles incoming HTTP requests.
- Verifies JWT authentication.
- Enforces role-based authorization and employee ownership restrictions.
- Validates request data using Zod.
- Executes database operations using MySQL.
- Records important request activities.

### Database Layer

MySQL stores the application's persistent data.

Main data entities:
- Users
- Service requests
- Request comments
- Activity logs
- Migration history

The `sla_due_at` timestamp is stored when a request is created, based on its priority target hours.

Activity records preserve who performed important request actions and when they occurred.

## 3. Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/auth/me` | Retrieve logged-in user identity |
| GET | `/api/dashboard` | Retrieve dashboard information |
| GET | `/api/requests` | Retrieve accessible requests |
| POST | `/api/requests` | Create a service request |
| GET | `/api/requests/:id` | Retrieve request details |
| PATCH | `/api/requests/:id` | Update request information |
| POST | `/api/requests/:id/comments` | Add a request comment |
| GET | `/api/users` | Retrieve the users list |
| GET | `/api/activity` | Retrieve activity records |
| GET | `/api/health` | Check API health |

## 4. Database Relationships

The main entity relationships are:

- Users to service requests (employee): One-to-many.
- Users to service requests (assignee): One-to-many.
- Service requests to request comments: One-to-many.
- Users to request comments: One-to-many.
- Users to activity logs: One-to-many.
- Service requests to activity logs: One-to-many.

A user can create multiple service requests, and a user can also be assigned multiple service requests.

A service request can contain multiple comments and activity records.

## 5. Security and Access Control

- JWT authentication protects secured API endpoints.
- Role-based authorization restricts access to permitted operations.
- Employee ownership checks prevent employees from accessing other employees' requests.
- Zod validates incoming request data.
- Parameterized SQL queries are used for database operations.
- Helmet, CORS configuration and rate limiting provide additional API protection.

## 6. SLA Calculation

The system calculates SLA due timestamps using the request priority target hours.

| Priority | SLA Target |
|---|---:|
| Critical | 4 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

SLA calculations use elapsed hours rather than business hours.

## 7. Request Activity Tracking

Important request operations generate activity records.

These records help track:
- Request status changes.
- Request assignment changes.
- Comments and other recorded request activities.

The activity history supports operational tracking and accountability.