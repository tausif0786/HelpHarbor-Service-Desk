# Test & Validation Plan

This document records the manual testing performed on HelpHarbor Service Desk. A test is marked Passed only when its expected behaviour has been verified.

## 1. Authentication Tests

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| AUTH-01 | Valid employee login | Employee successfully logs in and receives a valid identity/token | Passed - employee login and identity verified |
| AUTH-02 | Wrong password | 401 with safe error message | Passed - incorrect password rejected |
| AUTH-03 | Unauthenticated API request | 401 Unauthorized | Passed - API returned 401 with "Sign in required" |
| AUTH-04 | Invalid JWT token | 401 Unauthorized | Passed - invalid token rejected |

## 2. Role-Based Access Control (RBAC)

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| RBAC-01 | Employee requests users list | 403 Forbidden | Passed - employee received 403 |
| RBAC-02 | Employee opens another employee's request | 403 Forbidden | Passed - Aarav received 403 when accessing Priya's request |
| RBAC-03 | Employee comments on another employee's request | 403 Forbidden | Passed - unauthorized comment rejected |
| RBAC-04 | Employee accesses Activity Trail API | 403 Forbidden | Passed - employee access rejected |
| RBAC-05 | Employee attempts to update request status | 403 Forbidden | Passed - employee status update rejected |
| RBAC-06 | Agent attempts to create a request | 403 Forbidden | Passed - agent request creation rejected |
| RBAC-07 | Agent accesses Admin Activity Trail | 403 Forbidden | Passed - agent received 403 |
| RBAC-08 | Employee accesses User Directory | 403 Forbidden | Passed - employee received 403 |

## 3. Request Validation and Management

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| REQ-01 | Submit valid request | Unique request code and SLA due time generated | Passed - request creation verified |
| REQ-02 | Submit title shorter than 5 characters | 400 validation response | Passed - short title rejected |
| REQ-03 | Submit invalid department or priority | 400 validation response | Passed - invalid department and priority independently rejected |
| REQ-04 | Access unknown request ID | 404 Not Found | Passed - API returned 404 |
| REQ-05 | Submit comment shorter than 2 characters | 400 validation response | Passed - short comment rejected |
| REQ-06 | Submit comment longer than 1500 characters | 400 validation response | Passed - oversized comment rejected |
| REQ-07 | Submit valid minimum-length comment | 200 or 201 success response | Passed - API returned 201 |
| REQ-08 | Verify comment in request details | Saved comment appears in conversation | Passed - comment visibility verified |
| REQ-09 | Employee creates a valid request | Request created with a unique request code | Passed - Laptop keyboard issue request created |
| REQ-10 | Verify newly created request details | Title, description, department and priority match submitted values | Passed - request details verified |
| REQ-11 | Employee comments on own request | Comment is saved and visible in conversation | Passed - employee comment verified |

## 4. SLA Tests

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| SLA-01 | Critical priority request | SLA due exactly 4 elapsed hours after creation | Passed - 4-hour difference verified |
| SLA-02 | Overdue active requests | Dashboard overdue count matches active overdue requests | Passed - dashboard count of 3 matched 3 active overdue requests |
| SLA-03 | Medium priority request | SLA due exactly 24 elapsed hours after creation | Passed - 24-hour difference verified |
| SLA-04 | Low priority request | SLA due exactly 72 elapsed hours after creation | Passed - 72-hour difference verified |
| SLA-05 | High priority request | SLA due exactly 8 elapsed hours after creation | Passed - High priority SLA verified |

## 5. Request Workflow, Comments and Audit

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| FLOW-01 | Resolve then close request | Both status transitions accepted | Passed - Resolved to Closed verified |
| FLOW-02 | Close request directly from Open status | 400 response and status remains Open | Passed - invalid transition rejected |
| COMMENT-01 | Add valid comment | Comment saved and activity event recorded | Passed - comment and activity entry verified |
| AUDIT-01 | Update request status and assignment | Activity records created for both changes | Passed - status and assignment audit events verified |

## 6. Database Integrity

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| DATA-01 | Delete a request referenced by comments | Associated comments are automatically deleted through foreign-key cascade | Passed - comment existed before deletion and no associated comments remained afterward |

## 7. User Interface Tests

| ID | Scenario | Expected Result | Actual Result |
|---|---|---|---|
| UI-01 | Filter requests by Open status | Only Open requests are displayed | Passed - Open status filter verified |
| UI-02 | Search by request title and request code | Matching request appears for both searches | Passed - both search methods verified |
| UI-03 | Filter requests by Closed status | Only Closed requests are displayed | Passed - Closed status filter verified |

**Note:** A separate Priority Filter was not visible in the tested UI, so it is not recorded as an implemented feature.

## 8. Review Evidence

UI screenshots are stored in `docs/screenshots/`:

1. Successful login and authentication.
2. Admin dashboard and request statistics.
3. Service team and activity trail.
4. Request queue and request details.
5. Employee dashboard, My Requests and request details.

Additional test evidence, such as API responses and database verification outputs, may be saved in the `evidence/` directory.

Do not include real employee personal data, passwords, authentication tokens or database credentials in screenshots or evidence files.

## 9. Testing Notes

- Passed results are based on the testing history and observed responses recorded during manual verification.
- All listed authentication, RBAC, request validation, SLA, workflow, database integrity and UI scenarios are marked Passed based on recorded testing.
- No Priority Filter functionality is claimed because it was not visible in the tested interface.
- Keep test screenshots and database evidence available for project review.