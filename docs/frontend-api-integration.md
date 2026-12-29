# Nexus Frontend API Integration

The frontend uses `NEXT_PUBLIC_API_URL`, defaulting to `http://localhost:8000/api`, and sends cookies with every request.

## Authentication

- `POST /auth/manualLogin`
- `POST /auth/manualSignUp`
- `POST /auth/logout`
- `GET /auth/getProfile`
- `POST /auth/updateProfile`

## Organizations

- `GET /organization/getAllOrganization`
- `POST /organization/createOrganization`
- `GET /organization/getOrganizationById?organizationId=...`
- `POST /organization/invitations`
- `GET /organization/invitations?organizationId=...`
- `POST /organization/invitations/accept`
- `POST /organization/invitations/reject`
- `POST /organization/invitations/:invitationId/cancel`
- `POST /organization/invitations/:invitationId/resend`

## Projects

- `POST /project/createProject`
- `GET /project/getProjectById?projectId=...`
- `GET /project/getAllProjectByOrganization?organizationId=...`
- `POST /project/updateProject`

## Tasks

- `POST /task/createTask`
- `POST /task/assignTask`
- `POST /task/updateTask`
- `POST /task/deleteTask`
- `GET /task/getAllTaskByProjectId?projectId=...`
- `POST /task/createComment`

## Chat

- `GET /chat/conversations`
- `POST /chat/conversations`
- `GET /chat/conversations/:conversationId/messages`
- `POST /chat/conversations/:conversationId/messages`
- Socket namespace: `/chat`
- Socket events: `chat:join`, `chat:leave`, `chat:message`, `chat:message:new`, `chat:typing`, `chat:read`, `chat:presence`

## AI

- `POST /ai/chat`
- `GET /ai/conversations`
- `GET /ai/conversations/:conversationId`
- `POST /ai/conversations/:conversationId/delete`
- `POST /ai/web-search`
- `POST /ai/rag/search`
- `POST /ai/rag/ingest`
- `POST /ai/rag/documents/:documentId/delete`

## Notifications

- `GET /notification`
- `GET /notification/unread-count`
- `POST /notification/:notificationId/read`
- `POST /notification/read-all`
- `POST /notification/:notificationId/delete`

## Payments

- `POST /payment/generateSignature`
- `POST /payment/verifyPayment`

## Backend Integration Blockers

- Forgot/reset password APIs are missing.
- Password-change API is missing.
- Notification preferences API is missing.
- Subscription plan, current-subscription, seat usage, renewal, and payment-history APIs are incomplete.
- Organization member role/removal UI APIs are incomplete.
- Task get-by-ID API is missing.
- Project add/remove/update-role HTTP APIs are incomplete.
- The notification service has persistence but no Socket.IO notification gateway.
