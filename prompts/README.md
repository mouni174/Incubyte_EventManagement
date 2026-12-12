# AI Assistance Record & Prompt Exports

This directory stores the AI assistance record and available verified conversation exports for the Event Ticket Booking System assessment.

## Committed Conversation Files

1. **`prompts/chat.json`** (`1,182,982` bytes) — Original VS Code GitHub Copilot Chat JSON export covering project auditing, database/Prisma checks, backend verification, and assessment gap analysis.
2. **`prompts/claude prompts.pdf`** (`6,825,449` bytes) — Original 10-page Claude conversation PDF printout (`claude.ai`) used to summarize the assessment specification PDF and prepare structured implementation prompts.

## Tools Used

- **Claude** — used to summarize the assessment specification PDF and draft step-by-step prompts (`prompts/claude prompts.pdf`).
- **ChatGPT** — used for initial TypeScript/`ts-jest` dependency troubleshooting (commit `142e5cd`) and initial TDD/route-separation guidance (preserved in `backup-before-tdd-history-fix`).
- **GitHub Copilot in VS Code** — used for implementation review, identifying assessment API compatibility and database invariants, drafting focused tests/fixes, DateTimePicker UI improvements, and initial documentation (`prompts/chat.json`).
- **Google Antigravity** — used during incremental implementation checkpoints, TDD RED-GREEN execution (`e88b07d` → `ccef00e`, `95a74e0` → `1282d66`), automated test-DB migration setup (`43e1d94`), screenshot organization, and final documentation verification.

## Verification Approach

AI-generated suggestions were reviewed against the repository and verified with:

- Backend Jest tests and coverage (`npm test`, `npm run test:coverage`).
- Backend TypeScript and Prisma seed builds (`npm run build`).
- Prisma schema and migration checks (`npx prisma validate`, `npx prisma migrate status`).
- Frontend TypeScript, Oxlint, and Vite production builds (`npm run lint`, `npm run build`).
- Direct inspection of route definitions, migrations, environment files, and Git status.

## Completeness Status

Only verified exports without sensitive credentials have been committed. **Do not claim missing exports exist:**

- **Claude:** Committed (`prompts/claude prompts.pdf`).
- **GitHub Copilot (VS Code):** Initial implementation/review session committed (`prompts/chat.json`). A second local export (`prompts/chat.json2.json`, covering the DateTimePicker UI fix) was intentionally withheld from commit because tool output in that log contains a sensitive local credential string and requires developer redaction/rotation before committing.
- **ChatGPT:** **Missing** — no complete raw conversation export (JSON/HTML/Markdown) is present in `prompts/`.
- **Google Antigravity:** **Missing** — no raw exported session transcripts covering the implementation checkpoints or final audit/submission sessions are present in `prompts/`.

No conversation history has been fabricated or altered in this directory.
