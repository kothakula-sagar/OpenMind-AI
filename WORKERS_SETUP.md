# Cloudflare Workers deployment — OpenMind AI

This backend replaces the Python hosting layer for the browser portal and public assistant. Existing Firebase project, security rules, accounts, public URLs and knowledge are unchanged.

## Deploy from GitHub
- Repository: kothakula-sagar/OpenMind-AI; branch main.
- Project name: openmind-ai.
- Root directory: repository root (leave default /).
- Build command: blank.
- Deploy command: npx wrangler deploy.
- Disable preview builds to avoid exposing unintended deployments. Protect with Cloudflare Access: off (public customer API; owner settings use Firebase authentication).
- Stay on Workers Free. No paid AI service binding required.

## Configure runtime secrets, not build variables
Worker Settings → Variables and Secrets → Add → Secret:
- FIREBASE_SERVICE_ACCOUNT_JSON: JSON of a dedicated backend Google Cloud service account in the openmind-ai-6a951 project. Grant only Cloud Datastore User (roles/datastore.user) for Firestore document operations. Do not use owner/editor or a broadly privileged Firebase Admin key. Keep the downloaded JSON private; do not upload it to GitHub or paste into chat. This service account bypasses Firestore rules, so treat it as sensitive. Prefer short-lived identity federation in a production redesign.
- GROQ_KEY_ENCRYPTION_SECRET: 32 random bytes encoded as 64 hex characters. Generate on your own machine with Python: python -c "import secrets; print(secrets.token_hex(32))". Save securely. Changing it makes existing credentials unreadable; reconnect keys if necessary.

FIREBASE_PROJECT_ID and ALLOWED_ORIGIN are already set in wrangler.toml. Publish the runtime secret changes. Add .dev.vars to gitignore if developing locally.

## Activate
Open the actual workers.dev URL followed by /health. Expect {"ok":true,"configured":true,"mode":"groq-worker"} after adding secrets. This only confirms presence of settings, not their validity. Send the public Worker base URL to the maintainer (never send secrets). Set aiEndpoint in firebase-config.js to that HTTPS URL. The existing company portal then loads provider settings and can validate keys.

## Security and limits
The Worker verifies company ownership using the Firebase ID token and existing Firestore rules; revoked tokens may still work until expiry. Server credentials are encrypted using AES-GCM with the company slug bound to the ciphertext. Existing rules deny client reads/writes to _groq_credentials and _groq_usage. Daily quota reservations use Firestore conditional writes; requests count even if Groq fails. This uses UTC day limits 1–500. Existing Python Fernet-encrypted credentials, if any, require reconnecting through the Worker. CORS is not authentication or bot prevention. Public requests can exhaust company quota; add bot protection, IP/tenant throttling, usage alerts and stronger operational controls before production. No service-account private keys or Groq keys belong in GitHub.
Free limits include 10 ms CPU per request and 100,000 requests/day; benchmark actual runtime and account quotas before onboarding. Browser speech remains turn-based, not streaming.
See https://developers.cloudflare.com/workers/platform/limits/ and https://firebase.google.com/docs/firestore/use-rest-api.
