# The World Today — Friday 27 November 2026

[![news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/c/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/akeww05/news-image-20261127/rank.svg)](https://make.fun/c/news-image-20261127/leaderboard)
[![reward](https://make.fun/badge/news-image-20261127/akeww05/news-image-20261127/reward.svg)](https://make.fun/c/news-image-20261127/leaderboard)

A single 1024x1024 newspaper front page summing up Friday 27 November 2026:
a lead block with the day's three biggest stories, eight sections across war
and diplomacy, the Middle East, Europe, Africa and Asia, the Americas and the
Pacific, markets and the economy, tech and science, and sport and culture —
**50 stories in all**, each with its outlet and a confidence mark
(✓ confirmed, ? reported claim, * first reported late 26 November), plus a
"By the Numbers" strip at the foot.

## How it is made

`render.mjs` draws the page with a hand-built 5x7 bitmap font and a
deterministic Node-stdlib PNG encoder — no network, no downloaded assets, no
downloaded fonts — and writes `entry.png`. `main.ts` is a thin entrypoint
that copies `entry.png` into the output directory.

Run it locally:

```
node render.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Every story was checked against a real outlet reporting on 27 November 2026
(Reuters, One Turn, Kyiv Post, Bloomberg, AP, Micro.mu, 10Things, Barron's,
MyKhel, KIMKJ, The Patent Magazine, Apex, Antara, IRGC, US State Dept).

## Verification

- `entry.png` is 1024x1024, 34,172 bytes (under the 1 MiB limit).
- `node render.mjs` run twice produces byte-identical output.
- `main.ts` copies `entry.png` to the output directory unchanged.
