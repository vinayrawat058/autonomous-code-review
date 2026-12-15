# Agentic PR Review Studio

**Language scope: Python only.** This AI reviewer audits, rewrites, and sandboxes **Python** changes (pytest). There is no multi-language mode or language picker.

Backend agent + SSE API + React studio: paste or webhook → security review → refactor → sandbox → human approve → GitHub PR.

## Features

The agent walks five steps: ingest the diff, load context, security audit, refactor, then sandbox tests.

- **Security audit** sends the diff and the OWASP rulebook to Groq and returns a cited finding.
- **Refactor** rewrites that diff from the finding. On the sample login change, the pasted username becomes a `?` placeholder.
- **Sandbox** runs pytest on the rewrite. With Docker Desktop available (`SANDBOX_BACKEND=auto|docker`), tests run in an isolated container; otherwise they use a local temp folder.
- **Ingest** validates and normalizes the paste (BOM/CRLF stripped, size/file limits, null bytes rejected). Plain Python is wrapped as a synthetic unified diff; real `diff --git` hunks are cleaned and path-counted.
- **Retrieve (vector RAG)** embeds the local `repo_path` and `data/policies` into **Qdrant** (on-disk by default) with **FastEmbed**, then pulls nearby code chunks and OWASP / Python security sections for the diff.
- **FastAPI SSE** — `POST /api/agent/stream` runs the graph and pushes `started` / `node` / live `token` / `done` events.
- **React studio** — paste a diff, watch the graph sidebar, see original vs rewrite in Monaco, Approve / Reject, copy or resume by `thread_id`.
- **Approve → PR** — LangGraph pauses with `interrupt_before=["create_pr"]`. `POST /api/agent/approve` opens the GitHub PR (dry-run without `GITHUB_TOKEN`). `POST /api/agent/reject` clears the paused thread.
- **GitHub webhook** — `POST /api/github/webhook` verifies signatures, fetches the PR diff, runs the agent until interrupt, and posts findings (with `thread_id`) on the PR.

Secrets stay in `backend/.env` and are not committed. Add a GitHub PAT with `repo` scope as `GITHUB_TOKEN` for a real PR.

```powershell
# API
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000

# Studio (other terminal)
cd frontend
npm install
npm run dev
# open http://127.0.0.1:5173
```

Sandbox image (when using Docker):

```powershell
docker compose build sandbox
```

## Idea

Build a full-stack AI system that reviews **Python** pull-request diffs the way a senior engineer would. You paste a Python diff (and can point at a local repo). The system loads surrounding code and security-policy context, runs a multi-step agent through security audit, refactor, and a pytest sandbox loop, streams each step live to a React UI, and pauses for human approval before creating a pull request.

## Why this is different from similar AI agents

Most “AI code review” demos are a single chat prompt over a pasted diff. This project is an **orchestrated state machine**, not a one-shot completion:

- **Dual-layer RAG** grounds the review in real nearby code and in OWASP / policy rules.
- **A test-and-fix loop** retries the refactor when sandbox tests fail, up to a fixed limit.
- **Server-Sent Events** push each agent step and **Groq tokens live** to the UI.
- **Human-in-the-loop** uses LangGraph `interrupt_before` so the graph pauses before `create_pr` until you approve.

Stack: Python, FastAPI, LangGraph (Sqlite checkpointer + interrupt_before), Qdrant + FastEmbed, Docker sandbox, React with Tailwind and Monaco. **v0.2 is Python-only**; LLM tokens stream over SSE.
