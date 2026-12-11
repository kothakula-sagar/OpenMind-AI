# OpenMind AI

**Intelligence that speaks your business.**

An open-source-oriented platform in development for company-specific AI assistants, real-time voice conversations, customer support and business operations.

## Current release: landing page preview

- Responsive static landing page, animated voice interface and accessible navigation.
- Browser-based voice demo (scripted responses, not an LLM).
- Proposed API examples, industry use cases, architecture and roadmap.
- No external JavaScript libraries, API keys or backend required.

## Run locally

Open `index.html` in your browser, or serve it over localhost:

```sh
python -m http.server 8000
```

Visit http://localhost:8000. Browser speech recognition support varies; microphone permissions are required for Speak. Recognition may use the browser provider's online speech service. The Hear sample button uses browser text-to-speech and does not request a microphone. This site does not store audio or transcripts.

## Publish with GitHub Pages

In this repository, open **Settings → Pages → Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, then Save. The site URL is shown by GitHub after a successful deployment.

## Planned capabilities

- Company-scoped retrieval-augmented generation (RAG) and knowledge ingestion.
- Voice-to-voice streaming, multilingual speech, turn detection and interruption handling.
- Chat, agent administration, support automation and human handover.
- CRM, WhatsApp, website widgets, mobile and telephone integration.
- Developer APIs, usage controls, analytics and self-hosting.

Proposed stack: FastAPI, LiveKit, Faster Whisper, Qwen, Indic speech models, PostgreSQL/pgvector, Docker. Final model choices, licences, cost and performance are subject to validation.

## Status and safety

This is a product concept and static preview. No production AI, API, authentication, company database, telephone service or billing system is connected. Future work must address tenant isolation, authorized tool actions, consent, retention, encryption and audit logging.

## Licence

The landing page source is released under the MIT License. Third-party models and services have their own terms and licences.
