# OpenMind AI — Company workspace MVP

## What is implemented

- Email/password registration, login, verification, password reset and logout.
- One workspace per verified user; a unique immutable lowercase company URL slug is reserved atomically.
- Private text knowledge: paste content or upload TXT, Markdown, CSV or JSON (100 KB each, stored as text in Cloud Firestore).
- Explicitly approve a public draft before publication. Public content is separate from private uploads. Never publish secrets, personal records, non-public pricing or confidential documents.
- Share, update or unpublish the public assistant. Direct anonymous document reads are allowed only on the public collection; listing it is blocked.
- Public chat and turn-based browser voice (speech recognition and playback); keyword retrieval returns relevant excerpts, not a trained AI.
- Optional server using Ollama for model-generated answers based on public excerpts. No hosted server is supplied.
- GitHub Pages company link fallback: /OpenMind-AI/company-name redirects to /OpenMind-AI/assistant.html?company=company-name using the custom 404 page; after a successful load the browser restores the company-name URL. The first response is an HTTP 404, so it is not a true server-side rewrite. Use the query-string link for a guaranteed static URL. Dynamic company pages and login are noindex, not in the sitemap.

## Required Firebase configuration (new, dedicated project)

1. Open https://console.firebase.google.com/ and create a dedicated project, for example openmind-ai (Google will assign a unique project ID). Analytics is optional.
2. Register a Web app. In Project settings → Your apps → SDK setup and configuration, choose Config and copy the real web configuration into firebase-config.js. Do not use a service-account key, admin credentials or model API secret.
3. Authentication → Sign-in method → enable Email/Password. Under Settings → Authorized domains, add kothakula-sagar.github.io if not listed. Configure production password policy and test verification/reset emails.
4. Firestore Database → create database in production mode. Choose a region appropriate for the data. Deploy the supplied Firestore rules before testing or entering company data; do NOT enable permissive test mode.
5. To deploy rules and index exemptions using Firebase CLI, run from repo root:
   npx firebase-tools login
   npx firebase-tools deploy --only firestore --project YOUR_PROJECT_ID
   Alternatively publish firestore.rules in Firestore Rules and add the content-field index exemptions in the console.
6. Commit the web configuration to GitHub. It is intended to be public; database security is enforced by Firebase Auth and rules, not by hiding the config. Do not enable any API keys beyond required Firebase services.
7. Confirm GitHub Pages serves main / root. Open https://kothakula-sagar.github.io/OpenMind-AI/portal.html and perform the smoke test below.

The text-only MVP avoids Cloud Storage and can start with the Firebase Spark plan subject to project availability, quotas and current Firebase terms. PDF/DOCX, large files and private-source RAG are not implemented. Documents are not stored as original binary files.

## Smoke test (required before production)

- Register two test emails, verify both, create different company slugs. Attempt a duplicate slug and a reserved slug; both should fail.
- Save separate private documents. Check both workspaces can read only their own records, including direct SDK attempts. Verify unauthenticated private reads and all public writes are denied.
- Copy a selected document to the public draft, edit it, explicitly approve and publish. Check public link works in incognito and only approved content is returned.
- Check direct link and pretty redirect, duplicate slug rejection, update, unpublish, login, reset, file type/size and mobile voice support. Existing open tabs may retain earlier public content; unpublishing cannot revoke previously copied data.
- Review emulator tests/security rules before customer onboarding; configure rate limits, App Check as appropriate, observability, deletion/account recovery and abuse controls.

## Optional actual LLM inference

Install Ollama from https://ollama.com/ on a machine with sufficient compute and pull a commercially usable model (review model licence). Example:

    ollama pull qwen3:4b
    cd server
    python -m venv .venv
    # Activate your virtual environment, then:
    pip install -r requirements.txt
    python -m unittest test_retrieval

Set environment variables FIREBASE_PROJECT_ID (required), FIREBASE_WEB_API_KEY (if necessary for REST), OLLAMA_MODEL (default qwen3:4b), OLLAMA_URL (default http://127.0.0.1:11434), and ALLOWED_ORIGINS (default https://kothakula-sagar.github.io). Start locally:

    uvicorn main:app --host 127.0.0.1 --port 8000

Test GET /health and POST /v1/company/chat with {"company":"example-logistics","question":"What are your services?"}. Expose the API only behind a properly secured HTTPS reverse proxy; never expose the Ollama port. Set aiEndpoint in firebase-config.js to that HTTPS origin. A GitHub Pages HTTPS site cannot call an insecure remote HTTP endpoint. Server loads the public document using Firestore REST and respects public access rules, without Admin credentials. It selects relevant snippets and requests an answer from Ollama; prompt injection and hallucinations remain possible. Do not trust generated answers for consequential decisions. No actions, tool access or private data retrieval.

The basic server has a small global request limit and concurrency cap for development only. Production requires authentication/abuse prevention where appropriate, robust rate limiting, per-tenant quotas, monitoring, privacy review and scalability testing. It is not deployed by this repository.

## Status

Source committed; Firebase credentials, database rules deployment, end-to-end live testing and inference hosting are still required. No production authentication, voice streaming or AI inference is claimed until verified.
