# Mentor Demo Script - HelpHarbor Service Desk

**Estimated Duration:** 7-10 minutes

## 1. Introduction

Briefly introduce HelpHarbor Service Desk.

Explain that it is a role-based service request management application for handling IT, HR and Facility requests.

Mention the technology stack:

- Frontend: React and Vite
- Backend: Node.js and Express
- Database: MySQL
- Authentication: JWT
- Validation: Zod

## 2. Employee Workflow

1. Sign in using an Employee account.
2. Open the Create Request section.
3. Submit an IT request with High priority.
4. Show the generated request code.
5. Open My Requests and demonstrate the request list.
6. Open the request details and show its information.
7. Add a comment and demonstrate the conversation section.

## 3. Agent Workflow

1. Sign out from the Employee account.
2. Sign in using an Agent account.
3. Open the operational request queue.
4. Open the request created by the Employee.
5. Assign the request to an active agent.
6. Change the request status to In Progress.
7. Add a comment.
8. Show the Activity History and recorded changes.

## 4. Administrator Workflow

1. Sign out from the Agent account.
2. Sign in using an Administrator account.
3. Show the dashboard and request statistics.
4. Demonstrate department distribution and SLA overdue count.
5. Open the Activity Trail.
6. Explain how administrators monitor service operations.

## 5. Security and Validation Demonstration

Explain the security and validation checks verified during testing:

- Employee cannot access the users list.
- Employee cannot access another employee's request.
- Employee cannot update request status.
- Agent cannot create a service request.
- Unauthenticated API requests are rejected.
- Invalid JWT tokens are rejected.
- Invalid request fields and comments are rejected.

Mention that role-based access and employee ownership restrictions are enforced by the backend.

## 6. SLA Demonstration

Explain the priority-based SLA targets:

| Priority | SLA Target |
|---|---:|
| Critical | 4 hours |
| High | 8 hours |
| Medium | 24 hours |
| Low | 72 hours |

Demonstrate the SLA due timestamp on a request and explain that calculations use elapsed hours rather than business hours.

## 7. Known Limitations

Explain the current project scope:

- Email notifications are not implemented.
- File attachments are not implemented.
- External integrations are not included.
- Business-hours and holiday-based SLA calendars are not included.

## 8. Conclusion

Conclude the demonstration by highlighting:

- Role-based service request management.
- Request creation, assignment and status tracking.
- Comments and activity history.
- Priority-based SLA calculations.
- Backend authentication, authorization and validation.
- MySQL-based persistent data storage.

Refer to `TEST_PLAN.md` and the `evidence/` directory for manual testing results and supporting evidence.