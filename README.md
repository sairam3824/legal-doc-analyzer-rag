# Legal Document Analyzer (RAG)

AI-powered legal document analysis for contract review, clause extraction, risk scoring, and document-grounded Q&A.

## What This Repo Delivers

- Upload and parse legal documents (`.pdf`, `.docx`, `.txt`)
- AI clause extraction across common legal clause categories
- Risk scoring (`Low`, `Medium`, `High`) plus overall risk percentage
- Hybrid retrieval for chat: semantic vectors (70%) + BM25 keywords (30%)
- Streaming, context-grounded chat responses
- Markdown report export
- Local persistence for uploaded document metadata/text at `.data/documents`
- Automatic chat re-indexing from persisted text after memory resets
- Optional Bearer-token API protection (`API_ACCESS_TOKEN`)
- Per-IP API rate limiting (configurable runtime toggle for local dev)
- Security response headers (`X-Frame-Options`, `nosniff`, referrer/permissions policy)
- Health endpoint at `GET /api/health`

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- OpenAI API (`gpt-4o-mini`, `text-embedding-3-small`)
- `pdf-parse`, `mammoth`
- Vercel AI SDK (`ai`)

## Quick Start (2 Minutes)

### 1) Prerequisites

- Node.js 18+
- npm
- OpenAI API key

### 2) Install and Configure

```bash
git clone <repository-url>
cd legal-doc-analyzer-rag
npm install
cp .env.local.example .env.local
```

Edit `.env.local`:

```bash
OPENAI_API_KEY=sk-your-key-here
```

### 3) Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How It Works (Flow)

1. Upload file via UI (`/`) -> `POST /api/upload`
2. Server parses document, detects contract type, chunks text, embeds chunks
3. Vector/BM25 indexes are created in-memory for that document
4. Document text/metadata are persisted to `.data/documents`
5. Analysis page (`/analysis/[id]`) calls `POST /api/analyze`
6. Chat sends messages to `POST /api/chat` with document context retrieval
7. Export button calls `POST /api/export` to download Markdown report

## Project Structure

```text
legal-doc-analyzer-rag/
├── app/
│   ├── analysis/[id]/page.tsx
│   ├── api/
│   │   ├── analyze/route.ts
│   │   ├── chat/route.ts
│   │   ├── export/route.ts
│   │   ├── store/route.ts
│   │   └── upload/route.ts
│   ├── components/
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── analyzer.ts
│   ├── bm25.ts
│   ├── chunker.ts
│   ├── document-store.ts
│   ├── openai-client.ts
│   ├── parser.ts
│   ├── templates.ts
│   └── vectorstore.ts
├── .env.local.example
├── .eslintrc.json
├── README.md
├── torun.txt
└── package.json
```

## Environment Variables

Required:

```bash
OPENAI_API_KEY=sk-your-key-here
```

Optional hardening:

```bash
# If set, non-browser API calls require:
# Authorization: Bearer <API_ACCESS_TOKEN>
# (same-origin browser requests from this app are allowed)
API_ACCESS_TOKEN=replace-with-a-long-random-token

# For local-only troubleshooting (not recommended in production):
RATE_LIMIT_DISABLED=false
```

## API Endpoints

### `POST /api/upload`
Upload and process file.

Request:
- `multipart/form-data` with `file`

Response:

```json
{
  "documentId": "doc-...",
  "documentType": "NDA",
  "fileName": "contract.pdf",
  "chunkCount": 15
}
```

### `POST /api/analyze`
Analyze document clauses and risk.

Request:

```json
{
  "text": "document text (optional if documentId provided)",
  "documentType": "NDA (optional)",
  "documentId": "doc-123 (optional fallback source)"
}
```

### `POST /api/chat`
Chat with document using retrieved context.

Request:

```json
{
  "messages": [{ "role": "user", "content": "What are termination conditions?" }],
  "documentId": "doc-123"
}
```

Response:
- Streaming text

### `POST /api/export`
Export analysis as Markdown file.

### `GET /api/store?id=<documentId>`
Get stored metadata.

Use `GET /api/store?id=<documentId>&includeText=true` only when full text is required server-side.

### `POST /api/store`
Compatibility write endpoint. Upload flow already persists automatically.

### `GET /api/health`
Basic readiness endpoint.

## Run Modes

### Development

```bash
npm run dev
```

### Production (local)

```bash
npm run build
npm run start
```

### Quality checks

```bash
npm run lint
```

## Validation Checklist

- Upload works for `.pdf`, `.docx`, `.txt`
- Oversized files (>10MB) are rejected with clear error
- Analysis page loads and shows clauses + risk score
- Chat returns contextual answers from document
- Export downloads Markdown report
- `npm run lint` and `npm run build` both pass

## Storage and Persistence

- Persisted: document metadata + extracted text (`.data/documents`)
- In-memory: embeddings + BM25 indexes
- Behavior after restart: chat can rebuild index from persisted text automatically

## Deployment Notes

- Set `OPENAI_API_KEY` in hosting platform environment variables
- Set `API_ACCESS_TOKEN` for private/internal deployments
- On multi-instance deployments, shared persistent storage is recommended
- This repo does not include end-user accounts or multi-tenant isolation

## Troubleshooting

### Missing `OPENAI_API_KEY`
Set it in `.env.local` (local) or platform env settings (deployed).

### Upload fails
- Confirm file type: `.pdf`, `.docx`, `.txt`
- Confirm file size <= 10MB
- Verify file has readable text content

### Chat says document context not found
Re-upload the document and retry. This happens when no persisted text or invalid document ID is present.

### API returns `401 Unauthorized`
If `API_ACCESS_TOKEN` is configured, send `Authorization: Bearer <token>` for non-browser API clients (curl, scripts, integrations).

### API returns `429 Too Many Requests`
You are hitting the per-IP rate limit window. Retry after the indicated interval.

### Build or lint fails
Run:

```bash
npm install
npm run lint
npm run build
```

## Known Limits

1. Single-user local-first setup (no end-user login/auth UI)
2. Large documents may increase latency and token usage
3. Embeddings/indexes are not persisted to external DB/vector DB yet
4. No batch/queue pipeline yet

## Disclaimer

This tool provides informational analysis and does not constitute legal advice. Consult a qualified attorney for legal decisions.

## License

Apache-2.0 (see `LICENSE`).
