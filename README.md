# SkillBridge Kids

Two players. One Chiang Mai night-market simulation. Real skills for Thai students in grades 1–4.

The owner sets prices and stock. The customer buys needs and wants, or skips and saves. All money math is deterministic TypeScript. Convex syncs the room. Exa supplies a live headline. ElevenLabs reads tips aloud, with the browser voice as a fallback.

## Local

```bash
npm install
npx convex dev
npm run dev
```

Open http://localhost:3000. Create a room, then join the same code in a second tab or a private window and pick the other seat.

`npx convex dev` syncs to the dev deployment in `.env.local`. Do not commit `.env.local`.

## Sponsor check

```bash
npx convex run diagnostics:checkSponsors
```

Exa, ElevenLabs, and the LLM each return `{ ok, detail }`. Keys live on the Convex deployment (`LLM_API_KEY`, optional `LLM_BASE_URL` and `LLM_MODEL`, `EXA_API_KEY`, `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`). If `LLM_BASE_URL` is unset, an xAI (`xai-`), OpenRouter (`sk-or-`), Groq (`gsk_`), or Gemini (`AIza`) key is sent to that provider. Any other key is sent to OpenAI.
