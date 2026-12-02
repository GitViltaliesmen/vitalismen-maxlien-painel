# EC linked receipts V276 — 2026-12-01

Scope: Vitalismen Ecuador, current linked WhatsApp transport. No VSL, commercial
funnel, order, Dropi, Meta, pricing, authentication or account changes.

Production V275 receipt callbacks repeatedly fail with
`ec_bot_core_mongo_write_blocked:messages.updateMany`. They run outside the
verified inbound/HTTP AsyncLocalStorage scope. Provider acceptance alone is not
proof of delivery, and this error does not prove the cause of every missing or
encrypted message shown in the supplied screenshots.

V276 establishes context only around the fixed outbound receipt update, after
checking the exact current connected socket, approved account binding and active
sealed runtime. The listener captures its original socket. The update matches
provider, provider message ID, outgoing direction, session and increasing ack;
it cannot insert, send, replay or modify business records. The existing core
write guard remains intact. Original timestamps are preserved.

Targeted tests: 12 passed, including stale socket, unapproved account,
disconnected/unsealed runtime, absent proof, group/inbound rejection and context
isolation. These use a guarded persistence fixture, not live delivery proof.
The R2 fixture defers the guarded operation until the Mongoose-style Query is
awaited. It reproduced two failures in R1; awaiting the lazy query inside the
verified scope fixes those failures. R1 is not eligible for activation.

Deployment requires a new sealed successor of V275, materialized source hashes,
isolated full qualification, backup, activation and verification of symlink,
PM2 paths and actual process cwd. Until that completes this is a candidate.
Only the approved QA phone ending 8637 may receive a new validation message.
Ambiguous historical messages must not be replayed. A fresh readable QA message
and persisted provider receipt are separate acceptance criteria.
