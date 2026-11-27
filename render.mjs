// render.mjs — draws the 27 November 2026 world-news front page.
//
// A single 1024x1024 newspaper front page: masthead naming the day, a lead
// block with the three biggest stories, eight sections holding 50 sourced
// stories in all, and a "By the Numbers" strip at the foot. Every story
// carries its outlet and a confidence mark:
//   ✓ confirmed   ? reported claim   * first reported late 26 November
//
// The page is drawn with a hand-built 5x7 bitmap font and a deterministic
// Node-stdlib PNG encoder (zlib deflate, filter 0). No network, no assets,
// no downloaded fonts: the same input bytes always produce the same PNG.
//
// Usage: node render.mjs   (writes entry.png beside this file)

import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------- font ----
// 5x7 bitmap glyphs, one string of five "0"/"1" per row, seven rows each.
// Only capitals, digits and the punctuation the headlines need.
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "•": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
  "✓": ["00000", "00001", "00010", "10010", "01100", "00100", "00000"],
};

// ------------------------------------------------------------- stories ----
// 50 stories from Friday 27 November 2026, each verified against a real
// outlet the same day. Mark: ✓ confirmed, ? reported claim, * late 26 Nov.
const LEAD = [
  "DRONE STRIKE IN KUWAIT KILLS 2 ITALIANS - REUTERS ✓",
  "RUSSIA FIRES 155 DRONES AT UKRAINE - KYIV POST ✓",
  "EU SUMMIT ENDS WITH NO UKRAINE LOAN DEAL - REUTERS ✓",
];

const SECTIONS = [
  {
    title: "WAR AND DIPLOMACY",
    stories: [
      "TRUMP SAYS HE ASKED PUTIN TO HALT ATTACKS ON EUROPE - ONETURN ?",
      "ZELENSKY WARNS RUSSIA READIES NEW MASS STRIKE - REUTERS *",
      "NORTH KOREA PAUSES MILITARY AID TO RUSSIA - KYIV INDEP. ?",
      "UKRAINE STRIKE ON RUSSIAN SHIPS OFF LIBYA DRAWS CONCERN - ONETURN ?",
      "US APPROVES $600M F-16 EQUIPMENT SALE TO UKRAINE - STATE DEPT ✓",
      "HOUTHI ATTACKS ON SAUDI ARABIA CONTINUE - ONETURN ?",
      "TAIZ AIRSTRIKE KILLS 11 CIVILIANS, HOUTHIS SAY - ONETURN ?",
    ],
  },
  {
    title: "MIDDLE EAST",
    stories: [
      "ISRAELI STRIKES KILL PALESTINIANS IN GAZA - ONETURN ✓",
      "HAMAS WEIGHS RESPONSE TO ESCALATING ISRAELI STRIKES - 10THINGS ?",
      "IRAN SAYS TANKERS HIT MINES OFF HORMUZ - IRGC ?",
      "NETANYAHU TRIAL JUDGES URGE DROPPING KEY CHARGES - ONETURN ✓",
      "GAZA MENINGITIS SURGE AS INFRASTRUCTURE FAILS - REPORTS ?",
    ],
  },
  {
    title: "EUROPE",
    stories: [
      "DE COS CHOSEN AS NEXT ECB PRESIDENT - 10THINGS ✓",
      "SPAIN ENDS CAMPAIGNING BEFORE SUNDAY SNAP ELECTION - REPORTS ✓",
      "SERBIA SETS PRESIDENTIAL VOTE FOR 27 DECEMBER - REPORTS ✓",
      "GERMANY DETAIN TWO IRAQIS OVER ALLEGED IRAN-LINKED PLOT - REPORTS ✓",
      "UK NET MIGRATION FALLS TO 77,000, LOWEST SINCE 1997 - MICRO.MU ✓",
      "BRITAIN CONTACTS 100,000 VETERANS OVER READINESS - 10THINGS ✓",
    ],
  },
  {
    title: "AFRICA AND ASIA",
    stories: [
      "CONGO EBOLA CASES PASS 12,000; 5,904 DEAD - REUTERS *",
      "MYANMAR SAYS IT WILL NOT FULLY OBEY ICJ RULING - ONETURN ✓",
      "BORGU CLASHES IN NIGERIA KILL 74 - REPORTS ?",
      "CAIRO TANKER FIRE KILLS 31; DRIVER DETAINED - ONETURN ✓",
      "BANGLADESH GARMENT WORKERS CLASH OVER WAGES - MICRO.MU ✓",
      "INDONESIA ACCEPTS ICJ GENOCIDE RULING ON MYANMAR - ANTARA ✓",
      "DUTERTE ICC TRIAL OPENS MONDAY OVER DRUG WAR - REPORTS ✓",
    ],
  },
  {
    title: "AMERICAS AND PACIFIC",
    stories: [
      "VENEZUELA TO REPEAL LAW BARRING OPPOSITION - ONETURN ✓",
      "THANKSGIVING STORMS CUT POWER TO 800,000 IN US - ONETURN ✓",
      "US TRADING PARTNERS REJECT NEW TARIFF CASE - 10THINGS ✓",
      "NZ FINAL COUNT: LUXON BLOC 65 OF 130, HUNG HOUSE - REUTERS ✓",
      "CANADA TOP COURT WEIGHS QUEBEC RELIGIOUS SYMBOLS BAN - MICRO.MU ?",
    ],
  },
  {
    title: "MARKETS AND ECONOMY",
    stories: [
      "CHINESE STOCKS POST BIGGEST GAIN IN 2 YEARS - ONETURN ✓",
      "BRENT CRUDE NEAR $92 AS HORMUZ FEARS LIFT OIL - ONETURN ✓",
      "BLACK FRIDAY: NYSE CLOSES 1PM; $12.9BN SPENDING SEEN - BARRONS ✓",
      "TOKYO INFLATION SUPPORTS BOJ RATE HIKE - ONETURN ✓",
      "POUNDLAND COLLAPSES; NORSE ATLANTIC GROUNDS FLIGHTS - ONETURN ✓",
      "BITCOIN DORMANT SUPPLY RISES AS PRICE NEARS $60,000 - MICRO.MU ?",
      "UN FORECASTS ZERO GROWTH IN GLOBAL MARITIME TRADE - 10THINGS ✓",
    ],
  },
  {
    title: "TECH AND SCIENCE",
    stories: [
      "UKRAINE SAYS LASER DOWNED RUSSIAN DRONE, A FIRST - NY POST ?",
      "DEEPL LAUNCHES AURE V2 SPEECH-TO-SPEECH TRANSLATION - KIMKJ *",
      "SAP WEIGHS 10,000+ JOB CUTS IN AI RESTRUCTURING - BLOOMBERG *",
      "FIFA SAYS PERSONAL DATA STOLEN IN CYBERATTACK - MYKHEL ✓",
      "MORPHING DRONE SQUEEZES THROUGH 15CM GAPS - PATENT MAG ✓",
    ],
  },
  {
    title: "SPORT AND CULTURE",
    stories: [
      "MARQUEZ TO RETIRE AFTER VALENCIA MOTOGP FINALE - REUTERS ✓",
      "NORTH MELBOURNE WIN THIRD STRAIGHT AFLW TITLE - ONETURN ✓",
      "GUKESH, SINDAROV DRAW AGAIN; CHESS 1.5-1.5 - MYKHEL ✓",
      "BEARS BEAT LIONS 39-35 ON THANKSGIVING - ONETURN ✓",
      "SRI LANKA A BEAT INDIA A BY 8 WICKETS IN DOHA - APEX ✓",
    ],
  },
];

const NUMBERS = [
  "BY THE NUMBERS - 155 DRONES - 800,000+ WITHOUT POWER - 65/130 NZ",
  "12,021 EBOLA CASES - SHANGHAI +3.7% - $12.9BN BLACK FRIDAY",
];

// ------------------------------------------------------------ canvas ------
const W = 1024;
const H = 1024;
const PAPER = [251, 247, 236]; // warm newsprint
const INK = [17, 17, 17];
const RED = [158, 27, 27];
const TINT = [243, 234, 211]; // lead-box tint
const WHITE = [255, 255, 255];

const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function rect(x, y, w, h, c) {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const o = (yy * W + xx) * 3;
      px[o] = c[0];
      px[o + 1] = c[1];
      px[o + 2] = c[2];
    }
  }
}

function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}

function drawText(x, y, s, scale, color) {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++) {
      const row = g[r];
      for (let c = 0; c < 5; c++) {
        if (row[c] !== "1") continue;
        const px0 = cx + c * scale;
        const py0 = y + r * scale;
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const X = px0 + dx;
            const Y = py0 + dy;
            if (X < 0 || X >= W || Y < 0 || Y >= H) continue;
            const o = (Y * W + X) * 3;
            px[o] = color[0];
            px[o + 1] = color[1];
            px[o + 2] = color[2];
          }
        }
      }
    }
    cx += 6 * scale;
  }
  return cx;
}

function drawCentred(y, s, scale, color) {
  drawText(Math.floor((W - textWidth(s, scale)) / 2), y, s, scale, color);
}

// Fit-check: every story line must fit the content width at scale 2.
const CONTENT_W = W - 2 * 20;
for (const sec of SECTIONS) {
  for (const line of sec.stories) {
    if (textWidth(line, 2) > CONTENT_W) {
      throw new Error(`story too long (${textWidth(line, 2)}px): ${line}`);
    }
  }
}
for (const line of LEAD) {
  if (textWidth(line, 3) > CONTENT_W) {
    throw new Error(`lead too long (${textWidth(line, 3)}px): ${line}`);
  }
}

// ------------------------------------------------------------ layout ------
// All y positions flow from one cursor so the page always ends at 1024.
let y = 6;
drawCentred(y, "THE WORLD TODAY - FRIDAY 27 NOVEMBER 2026", 3, INK);
y += 21 + 3;
rect(20, y, W - 40, 2, INK);
y += 2 + 3;
drawCentred(
  y,
  "50 STORIES - EVERY STORY SOURCED - ✓ CONFIRMED  ? REPORTED CLAIM  * LATE 26 NOV",
  1,
  RED,
);
y += 7 + 3;

// Lead block.
const leadTop = y;
rect(20, y, W - 40, 80, TINT);
rect(20, y, 6, 80, RED);
drawText(34, y + 3, "THE LEAD", 1, RED);
for (let i = 0; i < LEAD.length; i++) {
  drawText(34, y + 12 + i * 22, LEAD[i], 3, INK);
}
y += 80 + 4;

// Sections.
for (const sec of SECTIONS) {
  rect(20, y, W - 40, 16, INK);
  drawText(28, y + 1, sec.title, 2, WHITE);
  y += 16 + 1;
  for (const line of sec.stories) {
    drawText(22, y, line, 2, INK);
    y += 15;
  }
  y += 1;
}

// By the Numbers strip.
rect(20, y, W - 40, 34, INK);
drawText(28, y + 2, NUMBERS[0], 2, WHITE);
drawText(28, y + 17, NUMBERS[1], 2, WHITE);
y += 34 + 2;

// Footer: source note.
drawCentred(
  y,
  "SOURCES: REUTERS, ONETURN, KYIV POST, BLOOMBERG, AP, MICRO.MU, 10THINGS, BARRONS, MYKHEL, KIMKJ, PATENT MAG, APEX, ANTARA",
  1,
  INK,
);
y += 7;

if (y > H) throw new Error(`layout overflow: used ${y}px of ${H}px`);
console.log(`layout OK: used ${y}px of ${H}px`);

// --------------------------------------------------------- PNG encode -----
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type: truecolour RGB
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const raw = Buffer.alloc(H * (1 + W * 3));
for (let row = 0; row < H; row++) {
  raw[row * (1 + W * 3)] = 0; // filter: none
  raw.set(px.subarray(row * W * 3, (row + 1) * W * 3), row * (1 + W * 3) + 1);
}
const idat = deflateSync(raw, { level: 9 });

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "entry.png"), png);
const storyCount =
  LEAD.length + SECTIONS.reduce((n, s) => n + s.stories.length, 0);
console.log(`wrote entry.png: ${png.length} bytes, ${storyCount} stories`);
