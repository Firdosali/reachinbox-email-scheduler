# ReachInbox Email Scheduler

A production-oriented full-stack email scheduler built for the ReachInbox.ai
SDE Intern hiring assignment.

## 1. Overview

Users log in with Google, register one or more sender identities (Ethereal
SMTP accounts), and schedule bulk email sends from a CSV/text list of
recipients. Sends are queued as BullMQ delayed jobs, processed by a
dedicated worker process, rate-limited per sender per hour via Redis, and
tracked to completion in PostgreSQL (the source of truth) with results
mirrored into Elasticsearch for search.

**No cron jobs are used anywhere.** Scheduling is implemented entirely with
BullMQ delayed jobs — see "Scheduling behavior" below.

## 2. Architecture