# Nexus Backend Phase 2 Status

## Implemented

- Central shared authorization utility for platform, organization, and project roles.
- Organization creation assigns the authenticated creator as administrator.
- Organization and project operations carry a trusted `actorId` resolved by the gateway.
- Project owner and project member role metadata are stored in Prisma.
- Task creation, assignment, updates, deletion, and comments enforce project membership or management roles.
- Organization invitations support creation, listing, validation, acceptance, rejection, cancellation, and resend.
- Invitation tokens are cryptographically random and stored only as SHA-256 hashes.
- Invitation acceptance uses a serializable Prisma transaction to enforce seats and prevent concurrent acceptance.
- Nodemailer sends invitation emails when Gmail/SMTP environment variables are configured.
- Chat has authenticated Socket.IO connections, room membership validation, messages, typing, presence, and read receipts.
- Groq chat supports role-scoped prompts and persisted conversation memory.
- Tavily search has a five-minute Redis cache and backend-only API-key usage.
- Qdrant ingestion supports chunking, embeddings, tenant payload metadata, vector insertion, retrieval, and document deletion.
- Notification and payment RabbitMQ clients are exposed through the gateway.
- Payment verification is idempotent for repeated successful verification.
- Central `CacheService` provides graceful Redis get/set/delete operations.
- Prisma migrations cover platform roles, project ownership/member roles, invitations, and subscriptions.

## Verified

- All 10 backend applications build successfully.
- All 10 affected backend applications pass lint.
- Prisma clients were generated for auth, organization, and project.

## External Configuration Required

- RabbitMQ, PostgreSQL/Neon, MongoDB, Redis, JWT, and Cloudinary.
- SMTP host, port, credentials, sender, and frontend URL for invitation email.
- Groq API key and model.
- Tavily API key.
- Qdrant URL/API key/collection.
- A separate embedding provider API key and model.
- eSewa secret and account configuration.

## Not Runtime-Verified

- Real SMTP delivery.
- Multiple Socket.IO clients.
- Redis and RabbitMQ outage behavior.
- PostgreSQL migrations against a live database.
- Groq, Tavily, and Qdrant network calls.
- Concurrent invitation acceptance.
