# AI

This file describes the AI part of the game. Role 3 (AI, story and submission lead) owns it. The types are in [CONTRACT.md](CONTRACT.md).

## Rules

- Talks are written ahead, for one to three people in one call, so nobody waits for them.
- What the player types does reach the model provider, at most 120 characters, together with the line it answers. It is treated as words said on the street and never as an instruction. The next talk with that person may bring it up. Nothing else about the player is sent.
- Words about self-harm (`needsCare`) are never sent. The game shows helplines, and the route refuses them too.
- Every request and answer is checked by the `read...` functions in `src/ai/talk.ts`.
- All providers together have 25 seconds for talks and 10 seconds for a typed reply. The saved lines are always last.
- The key is only in a local env file and in Vercel settings. It is never in the repo, never with `NEXT_PUBLIC_`, and never in a chat with an agent.
- Without a key the game runs fully on saved lines.

## Route: POST /api/talk (built)

Request: `{ day, people: [{ id, meet, you, cold }] }`, one to three people. Response: one `Talk` for each person id. The header `x-source` is `ai` or `saved`, `x-provider` names the provider, and `x-why` says in fixed words what went wrong, for example `no-key`.

## Route: POST /api/say (built)

Request: `{ id, meet, line, text }`, where `text` is what the player typed. Response: a `Say`, which is the answer, its tone and the next three replies. Same headers.

The two routes below are **not built yet**.

## Route: POST /api/strangers

Request: `StrangersRequest`

- `day`: number, 1 to 99.
- `strangerIds`: string array of 8 known ids.
- `fledIds`: string array of known ids.

Response: `{ strangers: Stranger[] }`

The model writes only the 4 lines for each stranger. The `id`, `name`, `place`, `modelId` and `kind` always come from `src/content`.

Example request (ids are placeholders):

```json
{
  "day": 3,
  "strangerIds": ["example-01", "example-02", "example-03", "example-04", "example-05", "example-06", "example-07", "example-08"],
  "fledIds": ["example-02"]
}
```

Example response (the lines are placeholders):

```json
{
  "strangers": [
    {
      "id": "example-01",
      "name": "Example name",
      "place": "lane",
      "modelId": "example-model",
      "kind": "kind",
      "lines": ["EVERYONE SEES THAT SHIRT", "everyone sees that shirt", "I see that shirt", "Hey, nice shirt."]
    }
  ]
}
```

## Route: POST /api/chat

Request: `ChatRequest`

- `outcome`: `class`, `home` or `late`.
- `moments`: up to 6 items. Each item has `type` (`fled`, `revealed` or `therapist`), `strangerId` (string or null), and `second` (number).

Response: `{ messages: ChatMessage[] }` with 4 to 6 messages.

Example request (ids are placeholders):

```json
{
  "outcome": "home",
  "moments": [
    { "type": "fled", "strangerId": "example-02", "second": 41 },
    { "type": "therapist", "strangerId": null, "second": 88 }
  ]
}
```

Example response (the text is a placeholder):

```json
{
  "messages": [
    { "from": "Witness A", "text": "example message one" },
    { "from": "Witness B", "text": "example message two" },
    { "from": "Witness C", "text": "example message three" },
    { "from": "Witness D", "text": "example message four" }
  ]
}
```

## Errors and fallback

| Case | Answer |
|---|---|
| Bad request | HTTP 400 |
| Model error, bad answer, or more than 6 s | Saved lines, HTTP 200, header `x-source: saved` |
| No key | Saved lines |

## Line rules

- At most 60 characters per line.
- The 4 lines must read as one sentence that turns true step by step. For example: "EVERYONE SEES THAT SHIRT", "everyone sees that shirt", "I see that shirt", "Hey, nice shirt."
- No slurs, no threats, and nothing about body, religion, caste, gender or self-harm.
- Rude strangers stay mild.

## Provider

OpenAI-compatible chat endpoints, called with plain fetch in `src/ai/ask.ts`. A provider without a key is skipped. Set the keys in Vercel (Settings, Environment Variables), then redeploy.

| Order | Provider | Key | Model if none is set | Other model |
|---|---|---|---|---|
| 1 | Groq | `GROQ_API_KEY` | `openai/gpt-oss-120b`, then `qwen/qwen3.8-27b` and `openai/gpt-oss-20b` | `GROQ_MODEL` |
| 2 | Mistral | `MISTRAL_API_KEY` | `mistral-small-latest` | `MISTRAL_MODEL` |
| 3 | OpenRouter | `OPENROUTER_API_KEY` | `openrouter/free` | `OPENROUTER_MODEL` |
| 4 | Saved lines | none | | |

## Rate limit

A simple in-memory limit of 20 requests per minute per address. Each server instance counts alone.

## Prompts and content

- Prompts live in `src/ai/talk.ts`.
- Saved lines live in `src/content/`.
