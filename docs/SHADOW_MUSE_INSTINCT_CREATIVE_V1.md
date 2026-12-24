# SHADOW Muse + Instinct + Creative Studio — v1 implementation slice

Date: 2026-12-24

## Architecture invariant
All additions are adapters and services around the existing `12-Core -> Unified150Orchestrator`. No core is deleted, replaced, or bypassed.

## Instinct / personal-agent target
- Proactive task intake, user-approved goals, durable task state, resume/checkpoints and notifications.
- Cloud browser and computer-use adapters.
- Email/calendar/app connectors with least-privilege scopes.
- Project-scoped memory, provenance, correction/deletion and isolation.
- Voice/personality layered over the same governed request lifecycle.
- Agent loop: understand -> plan -> authorize -> execute -> observe -> verify -> checkpoint -> report.

## Muse-inspired target
- Persistent personal context and project continuity.
- Cloud workspace/browser, long-running tasks and connected tools.
- Agent-generated apps/workflows and user-visible progress/audit trail.
- Human approval for consequential external actions.

## Creative Studio
- Creative Director, brief normalization, style/purpose/audience/brand/constraints.
- Image generation and editing through existing `/v1/images` and `/v1/images/edits`.
- Provider adapters: OpenAI, Gemini and Pollinations where configured.
- Target domains: brand identity, graphic design, illustration, vector, 3D art direction, motion/GIF and video.
- Quality gates and human review before publishing.
- Actual native 3D rendering, layered editable design files, reference-image identity memory and automated visual scoring remain future integrations.

## Implemented in this slice
- `backend/autonomy-governance.mjs`: truthful integration readiness and action classification.
- `backend/creative-studio.mjs`: provider readiness, structured creative brief planning and quality checklist.
- `GET /v1/autonomy/status`, `GET /v1/creative/status`, `POST /v1/creative/plan`.
- Contract tests for risk gating and creative planning.

## Not yet implemented / external dependencies
Cloud browser/computer runtime, durable background worker, email/calendar OAuth connectors, task persistence/resume, push notifications, native 3D renderer, editable layered design project format, automatic visual evaluation and live provider E2E are not claimed complete. They require concrete adapters, deployment configuration and integration tests.

## Security
Read/research/plan actions can be automatic. Messaging, email/calendar writes, file mutations, device actions, publishing, deployment, Git pushes/merges and financial actions require explicit approval. Unknown actions fail closed. Credentials stay in deployment secrets.


## MOD-124 — capability inventory and task routing

- Added `backend/capability-registry.mjs` as a machine-readable inventory of configured providers and task routes.
- Added `GET /v1/models/capabilities` and `POST /v1/models/route`.
- Text-task routing can select configured OpenAI, Anthropic/Claude, Gemini, DeepSeek, Mistral or xAI adapters based on task category.
- Existing image, image-edit, video, speech and transcription routes are reported only when their corresponding credentials are present.
- Music generation and native 3D authoring are explicitly reported as `not_integrated`; they are not represented as completed capabilities.
- Added deterministic tests for classification, configured-provider selection, unsupported capabilities and missing credentials.

This is an inventory/routing improvement, not live provider verification. It does not discover upstream model catalog changes, rotate model versions automatically, or execute music/3D generation. Live calls still require deployment credentials and provider-side availability.


## MOD-125 — read-only upstream model discovery

- Added `GET /v1/models/catalog` to query authenticated OpenAI, DeepSeek, Anthropic and Gemini model catalogs when their API credentials are configured.
- The catalog is read-only, bounds the returned model list, sanitizes provider errors, and never returns credentials.
- Model discovery does not silently change active models. A model upgrade must be compatibility-tested and released through the normal approval process.
- Mocked tests cover missing credentials, successful discovery, Gemini model-name normalization and error sanitization.
