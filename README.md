# Student Counseling Services prototype

This repository is a static website and an early Express/PostgreSQL backend concept for a student counseling service. The pages show example appointment, resource, event, login, and contact flows. They are not a live counseling service.

## Important safety and privacy limits

- Do not enter real student, health, appointment, or identity information.
- The site is not monitored and is not an emergency or crisis service. The emergency page intentionally does not publish unverified phone numbers. For immediate danger, contact emergency services where you are or go to the nearest emergency department.
- Counselor names, institutional contact details, policies, events, and resources are examples or placeholders. The project has no verified counseling staff, privacy policy, crisis contacts, registration process, or operational appointment service.
- The backend is a scaffold. It must not be deployed for real student data until authentication, authorization, booking rules, abuse controls, security review, operational monitoring, retention rules, and applicable institutional/legal requirements are designed and validated.

## Repository layout

- `backend/public/` — static prototype pages.
- `backend/server.js` — early Express API for login, events, appointment and event reads, and timeslot lookup.
- `backend/schema.sql` — initial PostgreSQL table definitions; it no longer inserts placeholder accounts or appointments.
- `backend/config.js` — required environment settings and validation.
- `backend/.env.example` — names of settings to configure locally; it contains no credentials.

## Local setup

Use Node.js 20 or later and PostgreSQL. From `backend/`:

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and set private database credentials plus separate random `JWT_SECRET` and `SESSION_SECRET` values of at least 32 characters.
3. Apply `schema.sql` to a disposable local database.
4. Set `CORS_ORIGIN` to the exact origin serving the site. Add comma-separated origins only when needed.
5. Start the API with `npm start`.

The sample login page does not have an account-creation workflow or seeded demo users, so a successful login cannot be demonstrated without implementing a controlled user-provisioning flow. Email-dependent appointment and event registration routes return a configuration error until mail settings are set.

Run the configuration tests and syntax checks with:

```sh
npm test
node --check server.js
node --check config.js
```

## Security notes

- Never commit `.env`, database credentials, email passwords, or signing secrets. `.gitignore` excludes local environment files.
- A database password was committed in an earlier public version of this repository. Treat it as exposed and rotate it at the database provider. Deleting `.env` from the current branch does not remove it from Git history.
- The session store is Express's in-memory development store and is not suitable for production. Configure a maintained persistent store and review session, CSRF, CORS, rate-limiting, input-validation, and authorization controls before deployment.
- No real student data, counseling records, or emergency contact details belong in this prototype.
