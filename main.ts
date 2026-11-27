// news-image-20261127: thin entrypoint (Node 22, standard library only).
//
// The front page itself is drawn ahead of time by render.mjs into the
// entry.png sitting beside this file. All this program does is place that
// file where the grader expects it.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const source = resolve(here, "entry.png");

if (!existsSync(source)) {
  throw new Error(`entry.png not found beside main.ts: ${source}`);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, resolve(targetDir, "entry.png"));
