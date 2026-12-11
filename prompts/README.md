# AI Assistance Record

This directory records the AI-assisted development work for the Event Ticket Booking System assessment.

## Tool

- **GitHub Copilot in VS Code**

## How AI was used

AI assistance was used for:

- Inspecting the existing backend, frontend, Prisma schema, migrations, and tests.
- Comparing the implementation with the Incubyte assessment requirements.
- Identifying missing API compatibility and database invariants.
- Writing focused tests for:
  - rejection of zero-total-seat events;
  - assessment-compatible API routes and request fields;
  - prevention of event capacity dropping below confirmed bookings.
- Applying small production changes after RED test failures.
- Reviewing test failures and TypeScript build errors.
- Preparing the project README and submission documentation.
- Inspecting Git state and preparing this repository for publication.

## Verification approach

AI-generated suggestions were reviewed against the repository and verified with:

- Backend Jest tests.
- Backend TypeScript and Prisma seed builds.
- Frontend TypeScript and Vite production builds.
- Direct inspection of route definitions, migrations, environment files, and Git status.

No application behavior was treated as complete until the relevant tests and builds were actually run.

## Session scope

The development sessions covered implementation review, TDD cycles, API compatibility, README preparation, and GitHub publication preparation. The repository does not contain a native tool export for the complete chat history, so this file records the AI assistance and verification scope without reproducing private system instructions or credentials.
