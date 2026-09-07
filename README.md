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
