# Role 3: AI, story and submission lead

Owner: to be filled in

## What you own and decide

- The AI routes, the prompts, the provider choice and the saved fallback lines.
- The story content: 24 regulars, therapist lines, thoughts and the ending text.
- The submission: playtest notes, Devpost, the video and the final check.
- Keys: the key is only in a local env file and in Vercel settings. You never put it in the repo or in a chat.
- AI rules live in [AI.md](../AI.md). The playtest answers go in docs/PLAYTEST.md, which you create in R3-6.

## Folders

- `src/ai/` (prompts, schemas, provider client, fallback)
- `src/content/` (regulars, saved lines, therapist lines, thoughts, ending)
- `app/api/`

## Read first

1. [AGENTS.md](../../AGENTS.md)
2. [docs/GAME.md](../GAME.md)
3. [docs/CONTRACT.md](../CONTRACT.md)
4. [docs/ARCHITECTURE.md](../ARCHITECTURE.md)
5. [docs/WORKFLOW.md](../WORKFLOW.md)
6. [docs/SCHEDULE.md](../SCHEDULE.md)
7. [docs/AI.md](../AI.md)

## Start sentence for opencode

```text
Read AGENTS.md. I am role 3. Read my role file and start the next open task.
```

## Tasks

Tick a box only when the done-when check is met. One task per session.

- [ ] R3-1 24 regulars with 4 saved lines each: 8 per place, 6 of the 24 rude, plus the judge. Done when: a test checks lengths and counts.
- [ ] R3-2 Provider choice with current free limits written in AI.md. Done when: the provider table in AI.md has limits, check date and the choice, and one real request returned valid lines.
- [ ] R3-3 /api/strangers with zod, 6 s limit, saved fallback. Done when: tests cover good answer, bad answer, slow answer and no key.
- [ ] R3-4 /api/chat, same rules as R3-3. Done when: tests cover good answer, bad answer, slow answer and no key.
- [ ] R3-5 Therapist lines, his thoughts, the ending text. Done when: the text is in src/content, no line is over 60 characters, and all three have read it.
- [ ] R3-6 Playtest with two people outside the team at 15:30 and 16:30: what were you trying to do, where were you stuck, do you want another go? Write the answers in docs/PLAYTEST.md. Done when: docs/PLAYTEST.md has the answers of two people for each round.
- [ ] R3-7 Devpost: two sentences, screenshots. Done when: the text and screenshots are saved in the Devpost draft.
- [ ] R3-8 Video, 90 seconds: open with the replay joke, then the same moment as he felt it, the breath, the reveal, AI in one shot, the ending. Done when: the video is at most 90 seconds and its link opens in a private window.
- [ ] R3-9 Submission check: public repo, live link, video link, credits, no key in the git history. Done when: every box of the submission checklist in SCHEDULE.md is ticked.
