# Policy release review

The five public pages are linked from the homepage, workspaces and sitemap. The support mailbox is the address displayed by the project owner in Google Cloud Branding. The manual deletion targets (7-day acknowledgment, 30-day fulfillment where feasible) are proposed operational commitments: the owner must confirm ability to meet them before public verification. No automated full-account deletion or legal certification is implemented.

Google-connected AI requests now require explicit per-request confirmation and are rendered outside persisted ordinary chat. Google data access is read-only and limited to the session. Ordinary chats still use unencrypted browser localStorage. Groq provider retention is subject to user/account settings. Review and test Google transfer, applicable provider terms, and data handling before submission. Consider reducing calendar.readonly to calendar.events.readonly in both code and consent settings; this release retains the existing scope so it does not break the owner's OAuth setup.

Before submitting for Google verification: verify public URLs and domain ownership, confirm the operator identity/contact and deletion process, complete privacy/security and functional tests, ensure OAuth client ID is configured, prepare an accurate demo video if required. Google approval is not guaranteed. Keep testing mode until ready.
