# Requirements & Scope — HelpHarbor Service Desk

## Target Users / Stakeholders

- **Employee:** Raises and tracks IT, HR, and Facility service requests.
- **Service Agent:** Reviews, assigns, and updates service requests.
- **Administrator:** Oversees service operations and team access.
- **Business Stakeholders:** Identify workload, request status, SLA risk, and department demand.

## In-Scope Workflow

1. Employee submits a request with department, category, title, description, and priority.
2. System generates a unique request code and SLA due timestamp.
3. Agent or administrator reviews the operational queue, assigns an agent, and updates request status or priority.
4. Employees and service teams exchange comments on requests.
5. System records traceable activity events for important actions.
6. Dashboard summarizes request volume, status, department distribution, overdue items, and average resolution time.

## Success Measures

- Every valid submission receives a unique request code.
- Every request has a department, priority, status, and SLA due timestamp.
- Employees can only view their own requests.
- Service roles can view and manage the operational queue.
- Status, assignment, and comment changes create activity records.
- Dashboard metrics are derived from persisted request data.

## Scope Boundaries

This implementation covers IT, HR, and Facility service requests.

SLA calculations use elapsed hours.

The following features are outside the current project scope:

- Email notifications
- File attachments
- External integrations
- Business-hours and holiday-based SLA calendars

These exclusions follow the supplied project brief and the implemented project scope.

## Validation

- Input schemas validate required fields and allowed enum values.
- API routes enforce authentication and role-based permissions.
- Employee ownership checks restrict access to individual requests.
- SQL queries use parameterized statements.
- Invalid input and unauthorized operations are handled through API validation and error responses.

Refer to `TEST_PLAN.md` for the manual testing and validation checklist.
