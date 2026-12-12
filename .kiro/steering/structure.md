# Project structure
/server/src
  index.js, config/env.js, config/sources.js
  services/olostepClient.js, services/llm.js
  models/ (Briefing, Event, ClaimCheck, Glossary)
  routes/
  modules/briefing, events, claims, tradeReady
/server/scripts  (testSources.js, seed.js)
/client/src  (api.js, pages for Briefing, EventRisk, ClaimCheck, TradeReady, components/)
Conventions: one module per folder, routes under /api, shared types validated with zod, short comment above each function.