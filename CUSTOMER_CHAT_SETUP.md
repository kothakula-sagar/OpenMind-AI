# Customer accounts and chat history (v0.5)

## Activation
Publish the updated firestore.rules in the existing Firebase project **openmind-ai-6a951** before testing. The new frontend and Cloudflare Worker require these rules. Existing company accounts and knowledge are unchanged. The assistant's approved knowledge now requires a verified Firebase account for direct client reads; owner publishing remains unchanged. The Cloudflare backend reads approved knowledge with its server identity. The old Python backend's anonymous public-read mode is not supported under these rules.

Customer sign-in uses the same Firebase Authentication project (email/password with email verification or Google sign-in). Google provider and GitHub Pages authorized domain must be enabled. Customer registration does not create a company workspace.

## Storage and sync
One ongoing chat per Firebase user UID and company slug. Individual message documents are stored at customer_chats/{uid}/companies/{slug}/messages/{uuid}. User messages and assistant responses (including error messages and measured timing) are saved immediately in localStorage and queued for Firestore. Only the verified customer can read/write that customer's chat through Firebase client rules, including when the customer is also a company owner. Server IAM administrators retain privileged access. Text is saved, not voice recordings. Failed responses are excluded from model context.

Local history loads first after authentication. Cloud synchronization then merges by immutable message UUID; on a new device the latest 100 cloud messages load. Local cache retains the latest 200 plus pending writes. It is not a complete transcript export. A retry writes identical document data, not a duplicate. Older messages remain in Firestore. The most recent six messages are sent to the AI model. Sync errors are displayed; use Sync chat history to retry. The lightweight Firestore client does not provide its own offline cache. Browser storage is not encrypted; use Remove local copy & sign out on shared devices. Cloud deletion and full-history pagination are not included in this release. Parallel tabs are not a guaranteed offline collaboration mode.

## Required tests
1. Signed-out user cannot send chat or call /v1/groq/chat directly.
2. Register and verify a customer, sign in, chat and confirm messages under customer_chats.
3. Refresh, check local history loads; sign in on another browser and check Firestore restore.
4. Same account visiting another company sees a different conversation.
5. A second user cannot read the first user's marker or messages; company owner cannot read other customers' messages.
6. Reject anonymous, unverified, mismatched UID or missing marker API requests. Confirm existing company portal and Groq settings still work.
7. Test offline or denied cloud writes and retries, sign-out/account switching during inference, voice mode, and quota behavior.
8. Confirm previously exposed keys have been rotated and use appropriate privacy disclosures before accepting real customers.

This is a development MVP. Rules need to be deployed and emulator/live security testing is required. Firestore read/write/storage quotas apply; saved content is user-provided and not an authoritative audit log. No old anonymous chat can be recovered because the earlier app kept it only in memory.
