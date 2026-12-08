# ISI EventHub

Academic event management, participant registration, and RAG-assisted communication platform built for **Institut Supérieur d'Informatique (ISI)** — **Université de Tunis El Manar (UTM)**.

## Overview

ISI EventHub unifies three core workflows across campus roles:

1. **Event Proposal & Review Workflow:** Organizers submit requests for campus events (`WORKSHOP`, `JPO`, `HACKATHON`) with schedule, venue, and capacity details for Scientific Board / Deanery review.
2. **Participant Catalog & Registration:** Participants browse approved events, filter by event category, and register for events via GraphQL with duplicate-registration protection.
3. **RAG Multi-Channel Post Generator:** Organizers generate channel-tailored announcements (`LinkedIn`, `Facebook`, `Instagram`, `Discord`) in `FR`, `EN`, or `AR` grounded in verified event data and institutional guidelines, then save or publish posts as `UniversityPost` records.

## Roles

- **Participant:** Browse approved events, filter by category (`ALL`, `WORKSHOP`, `JPO`, `HACKATHON`), and register (`registerForEvent`).
- **Organizer:** Submit event proposals (`submitEventRequest`), track approval status and refusal feedback in **My Event Proposals**, duplicate rejected drafts, and generate/dispatch posts (`createUniversityPost`).
- **Administrator / Scientific Board & Deanery:** Review event requests (`reviewEventRequest`), manage event publication, and oversee platform records.

## Tech Stack

- **Frontend:** React, TypeScript, `lucide-react`, scoped CSS (`index.css`)
- **Backend:** Spring Boot, Spring for GraphQL, Spring Data JPA, Spring AI
- **Database & Vector Store:** PostgreSQL with `pgvector` (`pgvector/pgvector:pg16`)

## Infrastructure Setup (PostgreSQL + PGVector)

Start a PostgreSQL container with `pgvector` enabled:

```bash
docker run -d \
  --name isi-eventhub-pgvector \
  -e POSTGRES_DB=isi_eventhub \
  -e POSTGRES_USER=isi_admin \
  -e POSTGRES_PASSWORD=isi_password \
  -p 5432:5432 \
  pgvector/pgvector:pg16
