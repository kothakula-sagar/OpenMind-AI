# Bring your own Groq key — OpenMind AI

Each verified company owner connects their own Groq API key, loads candidate models from Groq and selects one. The backend verifies chat compatibility with a small real completion. Customers use the existing public company URL; their requests use the selected model and only the published knowledge, with six recent conversation messages. Voice uses the existing browser speech pipeline.

## Secure backend required

GitHub Pages cannot keep provider credentials secret. Do not put Groq keys in frontend files, local storage, or public knowledge. The backend validates Firebase ID tokens and company ownership, encrypts keys using Fernet and stores ciphertext in _groq_credentials. Existing Firestore rules deny all client access to this collection and _groq_usage. The backend uses Firebase Admin credentials, which bypass rules, so its host must be trusted. Existing public and private data schemas are unchanged.

## Deploy

1. Choose a trusted machine or Python hosting service with HTTPS (no Firebase Blaze upgrade is required if hosting separately). Create a dedicated restricted backend service identity in the Firebase project's Google Cloud IAM, granting only the needed Firestore and Firebase Authentication permissions. Prefer workload identity; if using a service-account file, keep it outside the repo and set GOOGLE_APPLICATION_CREDENTIALS to its secure local path.
2. Install dependencies: cd server; pip install -r requirements.txt
3. Generate a persistent encryption secret locally: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
4. Set GROQ_KEY_ENCRYPTION_SECRET to that secret in the backend host's secret settings. Never commit it. Back it up securely; rotation requires re-encrypting stored keys or reconnecting companies.
5. Set FIREBASE_PROJECT_ID=openmind-ai-6a951 and ALLOWED_ORIGINS=https://kothakula-sagar.github.io. Launch: uvicorn main:app --host 0.0.0.0 --port 8000. Put behind HTTPS with request size limits and gateway rate limits. Do not expose local credentials or enable request-body logging.
6. Set aiEndpoint in firebase-config.js to your real HTTPS backend origin, then commit it. Until then the owner form is disabled and public assistants use FAQ retrieval.
7. Test with a dedicated low-quota Groq API key. In the company portal, load models, choose one, set a daily request limit, approve provider data sharing, test and save. Verify public chat and voice. Disconnect deletes the stored encrypted credential; revoke it separately in Groq.

## Limits and testing

Default 50 public requests/day per company (UTC), adjustable to 1–500. Reservations are transactional and include failed provider requests. Global in-process limit is 60 requests/minute; this does not replace a gateway, bot prevention, per-user/IP protections, cost alerts, key rotation and monitoring. Public traffic can exhaust company quota. Groq free limits vary by model and plan. Model listing is filtered heuristically, and saving verifies the selected candidate supports chat. Conversation history is client-supplied untrusted context, not identity. Long published content uses simple token retrieval, not vector search; responses may be inaccurate. The public draft is sent to Groq; never add secrets or confidential data. No provider key is returned to the client. No production deployment or live Groq test is claimed.

Existing Firestore rules do not need changing for this integration. Test tenant A cannot access B settings, expired/revoked tokens are denied, unauthenticated settings are denied, client Firestore reads of credentials are denied, invalid keys fail, quota caps hold, disconnect works, and unpublished companies return 404. Verify model changes and language/voice behavior. Groq API documentation: https://console.groq.com/docs/api-reference
