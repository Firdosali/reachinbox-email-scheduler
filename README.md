# ReachInbox Email Scheduler

A full-stack email scheduling application that allows authenticated users to configure email senders, schedule emails, control sending rate and delay, and track scheduled and sent emails.

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios

### Backend
- Node.js
- Express
- TypeScript
- Prisma
- PostgreSQL
- Redis
- BullMQ
- Elasticsearch
- Nodemailer
- Google OAuth

---

# Features Implemented

## Backend

### 1. Email Scheduler
- Schedule emails for a future date and time.
- Multiple recipients can be scheduled in one request.
- Configurable delay between consecutive emails.
- Scheduled emails are stored in the database.
- BullMQ is used to process scheduled email jobs.

### 2. Persistence

Scheduled emails are persisted in PostgreSQL using Prisma.

The application does not rely only on in-memory timers. Email records and their scheduling information are stored in the database, allowing scheduled work to remain available after a backend restart.

BullMQ and Redis are used for background job processing.

### 3. Rate Limiting

The application supports a configurable hourly sending limit per sender.

The worker checks the sender's hourly limit before sending an email. If the limit has been reached, the email is returned to the scheduled state and moved to the next available hourly window.

### 4. Concurrency

BullMQ Worker concurrency is configurable through the application environment.

Email processing is coordinated through Redis and database status updates so that an email cannot be processed by multiple workers at the same time.

An atomic database update changes an email from `SCHEDULED`/`FAILED` to `PROCESSING` before sending.

### 5. Email Status Tracking

Emails can have states such as:

- `SCHEDULED`
- `PROCESSING`
- `SENT`
- `FAILED`

The dashboard displays scheduled and sent emails.

### 6. Sender Management

Users can add their own email sender configuration including:

- Sender name
- Email address
- SMTP host
- SMTP port
- SMTP username
- SMTP password / application password

SMTP credentials are not returned in sender API responses.

---

# Frontend

### 1. Login

Google authentication is supported through the backend authentication system.

### 2. Dashboard

The dashboard provides:

- Scheduled Emails table
- Sent Emails table
- Compose New Email
- Add Sender
- Logout
- User information

### 3. Compose Email

Users can:

- Select a sender
- Enter a subject
- Enter an email body
- Add multiple recipients
- Paste recipient addresses
- Upload `.csv` or `.txt` recipient files
- Set a start time
- Configure delay between emails
- Configure an hourly sending limit

Duplicate recipients are detected and removed before scheduling.

### 4. Scheduled Emails

Displays emails that are currently scheduled or being processed.

### 5. Sent Emails

Displays successfully sent emails.

### 6. Error and Loading States

The frontend includes loading, error and empty states to provide feedback during API operations.

---

# Architecture Overview

```text
                    ┌─────────────────────┐
                    │      Frontend       │
                    │ React + TypeScript  │
                    └──────────┬──────────┘
                               │
                               │ HTTP API
                               ▼
                    ┌─────────────────────┐
                    │       Express       │
                    │      Backend        │
                    └──────┬──────┬───────┘
                           │      │
                 ┌─────────┘      └─────────┐
                 ▼                          ▼
        ┌────────────────┐          ┌────────────────┐
        │  PostgreSQL    │          │     Redis      │
        │    Prisma      │          │    BullMQ      │
        └────────────────┘          └───────┬────────┘
                                            │
                                            ▼
                                  ┌───────────────────┐
                                  │   Email Worker    │
                                  │     BullMQ        │
                                  └─────────┬─────────┘
                                            │
                                            ▼
                                  ┌───────────────────┐
                                  │   SMTP / Email    │
                                  │     Provider      │
                                  └───────────────────┘

How Scheduling Works
The user opens the Compose Email interface.
The user selects a sender and enters the recipients, subject and body.
The user selects the scheduled start time.
The frontend sends the scheduling request to the Express backend.
The backend validates the request.
Email records are stored in PostgreSQL with the SCHEDULED status.
BullMQ/Redis handles background email processing.
When a scheduled job becomes available, the worker processes it.
The worker checks:
Whether the email is already sent
Minimum delay between sends
Hourly sender rate limit
The worker sends the email through SMTP.
The email status is updated to SENT.
If sending fails, the email is marked FAILED and BullMQ retry behavior can be applied.
Persistence on Restart

Email scheduling information is persisted in PostgreSQL rather than depending only on an in-memory timer.

Redis/BullMQ provides the background job queue.

The email worker is started when the backend starts:

backend/src/queues/email.worker.ts

The worker processes pending jobs after the backend is running again.

Because the email records are persisted in PostgreSQL and the queue is backed by Redis, scheduled work can survive a backend restart rather than being lost with application memory.

Rate Limiting and Delay

Two controls are available:

Delay Between Emails

The user can configure a delay in milliseconds between emails from the same sender.

For example:

Delay = 2000 ms

means the worker waits approximately two seconds between eligible sends.

Hourly Limit

The user can configure an hourly limit for a sender.

For example:

Hourly limit = 200

limits the sender to 200 emails in an hourly window.

If the hourly limit is reached, remaining emails are rescheduled for the next available hourly window.

Redis is used to coordinate rate-limit state across workers.

Backend Setup
Requirements

Install the following:

Node.js
PostgreSQL
Redis
Elasticsearch
Install Dependencies
cd backend
npm install
Environment Variables

Create:

backend/.env

Do not commit this file to GitHub.

Use the provided environment example as a reference.

Example configuration:

PORT=5000

DATABASE_URL=your_postgresql_connection_string

REDIS_URL=your_redis_connection_string

ELASTICSEARCH_URL=your_elasticsearch_url

GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=your_google_callback_url

SESSION_SECRET=your_session_secret

MIN_EMAIL_DELAY_MS=2000

WORKER_CONCURRENCY=5

Use the actual variable names from the project's .env.example file.

Database

Run Prisma migrations:

npx prisma migrate dev

Generate Prisma Client:

npx prisma generate
Start Backend
npm run dev

The backend runs on:

http://localhost:5000

The Bull Board interface is available at:

http://localhost:5000/admin/queues

Authentication may be required to access Bull Board.

BullMQ Worker

The BullMQ email worker is located at:

backend/src/queues/email.worker.ts

The worker is started when the backend server starts.

The worker:

Reads scheduled email jobs
Claims emails atomically
Applies delay controls
Applies hourly rate limits
Sends emails
Updates email status
Handles failures and retries
Frontend Setup

Install dependencies:

cd frontend
npm install

Create:

frontend/.env

Configure the frontend API URL according to the environment configuration.

Start the frontend:

npm run dev

The Vite development server will provide the frontend URL in the terminal.

Ethereal Email Setup

Ethereal Email can be used as a test SMTP provider so that real emails do not need to be sent through a production mailbox.

Create an Ethereal test account and obtain its SMTP credentials.

Configure the sender in the application using the Ethereal SMTP details:

SMTP Host
SMTP Port
SMTP Username
SMTP Password

For example, the SMTP configuration supplied by Ethereal can be entered through:

Dashboard → Add Sender

The SMTP username and password should be kept private and must not be committed to GitHub.

The received test messages can be inspected using the Ethereal Email preview/inbox functionality.

Running the Complete Application

Start the required infrastructure:

PostgreSQL
Redis
Elasticsearch

Then start the backend:

cd backend
npm run dev

Start the frontend in another terminal:

cd frontend
npm run dev

Open the frontend in the browser.

Restart Scenario

The application is designed so that scheduled email information is persisted rather than being dependent solely on frontend state or an in-memory JavaScript timer.

To test persistence:

Schedule an email for a future time.
Confirm that it appears under Scheduled Emails.
Stop the backend server.
Start the backend again.
Confirm that the scheduled email is still present.
Allow the scheduled time to arrive.
Confirm that the email is processed and appears under Sent Emails.
Demo

The demonstration video covers:

User login.
Adding an email sender.
Creating a scheduled email.
Viewing the email in Scheduled Emails.
Email processing by the BullMQ worker.
Viewing the email in Sent Emails.
Backend restart scenario.
Persistence of future scheduled emails.
Optional demonstration of email delay/rate limiting.

The demonstration video is kept under the required 5-minute limit.

Assumptions, Shortcuts and Trade-offs
SMTP credentials are provided by the user/test environment rather than hard-coded into the application.
Ethereal Email can be used as a safe test SMTP provider during demonstration.
PostgreSQL is used as the persistent source of email and sender data.
Redis is used for BullMQ background processing and rate-limit coordination.
Elasticsearch is used for email indexing/search-related functionality.
The implementation prioritizes reliable scheduling, persistence and controlled sending over advanced campaign-management functionality.
The current application is intended as an assignment/demo implementation rather than a production-scale marketing platform.
Production deployment would require additional infrastructure, secret management, monitoring, alerting and operational controls.
Project Structure
reachinbox-email-scheduler/
│
├── backend/
│   ├── prisma/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── queues/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   └── package.json
│
├── docker-compose.yml
└── README.md
