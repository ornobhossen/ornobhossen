#!/usr/bin/env node
// Generates an original pixel-art profile from your own public GitHub data.
// No borrowed templates or assets. Run from the repo root: npm run generate
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import jpeg from "jpeg-js";
import { config } from "../config.mjs";
import { writeAnimations } from "./animations.mjs";

const ROOT = process.cwd();
const ASSETS = join(ROOT, "assets");
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const nf = new Intl.NumberFormat("en-US");

const HEADERS = {
  Accept: "application/vnd.github+json",
  "User-Agent": "pixel-room-generator",
  "X-GitHub-Api-Version": "2022-11-28",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);
const clip = (v, n) => {
  const s = String(v ?? "");
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};
const px = (x, y, w, h, fill, extra = "") => {
  const attrs = `x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"`;
  return extra.trimStart().startsWith("<")
    ? `<rect ${attrs}>${extra}</rect>`
    : `<rect ${attrs} ${extra}/>`;
};

const THEMES = {
  dark: {
    bg: "#0b0d14", panel: "#11141d", panel2: "#161a26", border: "#252b3b",
    ink: "#e6edf3", muted: "#8b949e", faint: "#5b6373",
    accent: "#7ee787", cyan: "#79c0ff", amber: "#e3b341", pink: "#ff7b92", violet: "#bc8cff",
    cream: "#f2e8cf", creamInk: "#2a2118", screen: "#070b12",
    cell0: "#161b22", cell1: "#0e4429", cell2: "#006d32", cell3: "#26a641", cell4: "#39d353",
    wall: "#151826", wallLine: "#1c2030", floor: "#0f1119", floorLine: "#1a1d29",
    wood: "#8a5a3b", woodDark: "#5b3a27",
    skyNight: ["#0b1430", "#12204a", "#1b3168", "#2a4a86"],
    skyDay: ["#2b6cb0", "#4a9fd8", "#7cc4e8", "#ffd9a8"],
  },
  light: {
    bg: "#f7f8fb", panel: "#ffffff", panel2: "#f0f2f7", border: "#d0d7e2",
    ink: "#1f2430", muted: "#5c6575", faint: "#98a1b0",
    accent: "#1a7f37", cyan: "#0969da", amber: "#9a6700", pink: "#bf3989", violet: "#8250df",
    cream: "#fff8e7", creamInk: "#2a2118", screen: "#0b1020",
    cell0: "#ebedf0", cell1: "#9be9a8", cell2: "#40c463", cell3: "#30a14e", cell4: "#216e39",
    wall: "#e9edf5", wallLine: "#dbe1ec", floor: "#d8dee9", floorLine: "#c6cedb",
    wood: "#b9805d", woodDark: "#8a563c",
    skyNight: ["#2b2857", "#3d3676", "#574a96", "#7a63b5"],
    skyDay: ["#79c8f2", "#a5e2f7", "#cdefff", "#ffe2bb"],
  },
};
const theme = (name) => ({ ...THEMES[name], ...(config.colors || {}) });

/* --- original 5x7 bitmap font --- */
const GLYPHS = {
  A: "01110/10001/10001/11111/10001/10001/10001",
  B: "11110/10001/10001/11110/10001/10001/11110",
  C: "01111/10000/10000/10000/10000/10000/01111",
  D: "11110/10001/10001/10001/10001/10001/11110",
  E: "11111/10000/10000/11110/10000/10000/11111",
  F: "11111/10000/10000/11110/10000/10000/10000",
  G: "01111/10000/10000/10111/10001/10001/01111",
  H: "10001/10001/10001/11111/10001/10001/10001",
  I: "11111/00100/00100/00100/00100/00100/11111",
  J: "00111/00010/00010/00010/00010/10010/01100",
  K: "10001/10010/10100/11000/10100/10010/10001",
  L: "10000/10000/10000/10000/10000/10000/11111",
  M: "10001/11011/10101/10101/10001/10001/10001",
  N: "10001/11001/10101/10011/10001/10001/10001",
  O: "01110/10001/10001/10001/10001/10001/01110",
  P: "11110/10001/10001/11110/10000/10000/10000",
  Q: "01110/10001/10001/10001/10101/10010/01101",
  R: "11110/10001/10001/11110/10100/10010/10001",
  S: "01111/10000/10000/01110/00001/00001/11110",
  T: "11111/00100/00100/00100/00100/00100/00100",
  U: "10001/10001/10001/10001/10001/10001/01110",
  V: "10001/10001/10001/10001/10001/01010/00100",
  W: "10001/10001/10001/10101/10101/11011/10001",
  X: "10001/10001/01010/00100/01010/10001/10001",
  Y: "10001/10001/01010/00100/00100/00100/00100",
  Z: "11111/00001/00010/00100/01000/10000/11111",
  0: "01110/10011/10101/10101/10101/11001/01110",
  1: "00100/01100/00100/00100/00100/00100/01110",
  2: "01110/10001/00001/00010/00100/01000/11111",
  3: "11110/00001/00001/01110/00001/00001/11110",
  4: "00010/00110/01010/10010/11111/00010/00010",
  5: "11111/10000/11110/00001/00001/10001/01110",
  6: "00110/01000/10000/11110/10001/10001/01110",
  7: "11111/00001/00010/00100/01000/01000/01000",
  8: "01110/10001/10001/01110/10001/10001/01110",
  9: "01110/10001/10001/01111/00001/00001/01110",
  " ": "00000/00000/00000/00000/00000/00000/00000",
  ".": "00000/00000/00000/00000/00000/01100/01100",
  ",": "00000/00000/00000/00000/01100/00100/01000",
  ":": "00000/01100/01100/00000/01100/01100/00000",
  "-": "00000/00000/00000/11111/00000/00000/00000",
  "/": "00001/00010/00010/00100/01000/01000/10000",
  "!": "00100/00100/00100/00100/00100/00000/00100",
  "?": "01110/10001/00001/00010/00100/00000/00100",
  ">": "10000/01000/00100/00010/00100/01000/10000",
  "<": "00001/00010/00100/01000/00100/00010/00001",
  "*": "00000/10101/01110/11111/01110/10101/00000",
  "+": "00000/00100/00100/11111/00100/00100/00000",
  "_": "00000/00000/00000/00000/00000/00000/11111",
  "(": "00010/00100/01000/01000/01000/00100/00010",
  ")": "01000/00100/00010/00010/00010/00100/01000",
  "=": "00000/00000/11111/00000/11111/00000/00000",
  "°": "01100/10010/01100/00000/00000/00000/00000",
  "·": "00000/00000/00000/00000/01100/00000/00000",
};

const pixelWidth = (text, scale) => Math.max(0, String(text).length * 6 * scale - scale);

function pixelText(text, x, y, scale, color) {
  let d = "";
  [...String(text).toUpperCase()].forEach((char, i) => {
    const rows = (GLYPHS[char] || GLYPHS["?"]).split("/");
    rows.forEach((row, r) => {
      [...row].forEach((bit, c) => {
        if (bit === "1") {
          const bx = x + (i * 6 + c) * scale;
          const by = y + r * scale;
          d += `M${bx} ${by}h${scale}v${scale}h-${scale}z`;
        }
      });
    });
  });
  return `<path d="${d}" fill="${color}" shape-rendering="crispEdges"/>`;
}

function spriteGlyph(rows, x, y, scale, color) {
  let d = "";
  rows.forEach((row, r) => {
    [...row].forEach((bit, c) => {
      if (bit === "1") {
        const bx = x + c * scale;
        const by = y + r * scale;
        d += `M${bx} ${by}h${scale}v${scale}h-${scale}z`;
      }
    });
  });
  return `<path d="${d}" fill="${color}" shape-rendering="crispEdges"/>`;
}

const STAR = ["...1...", "...1...", "1111111", ".11111.", "..111..", ".11.11.", "1.....1"];
const FORK = ["11.....11", "11.....11", "11.....11", "11.....11", "111111111", "....1....", "....1....", "....1....", "....1...."];

function label(font, x, y, value, size, color, extra = "") {
  const attrs = `x="${x}" y="${y}" fill="${color}" font-family="${font}" font-size="${size}"`;
  return extra.trimStart().startsWith("<")
    ? `<text ${attrs}>${extra}${esc(value)}</text>`
    : `<text ${attrs} ${extra}>${esc(value)}</text>`;
}
const text = (x, y, value, size, color, extra = "") => label(SANS, x, y, value, size, color, extra);
const mono = (x, y, value, size, color, extra = "") => label(MONO, x, y, value, size, color, extra);

function panel(w, h, t, body, accent = t.accent) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.panel}" stroke="${t.border}"/>
${px(24, 0, w - 48, 3, accent, 'opacity="0.85"')}
${body}
</svg>`;
}

async function getJson(path) {
  const res = await fetch(`https://api.github.com${path}`, { headers: HEADERS });
  if (!res.ok) throw new Error(`${res.status} ${path}: ${await res.text()}`);
  return res.json();
}

const compact = (n) => {
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, "")}K`;
  return nf.format(n);
};

/* --- avatar, decoded into a real pixel grid --- */
function boost([r, g, b]) {
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const sat = 1.15;
  const out = [r, g, b].map((v) => {
    const mixed = luma + (v - luma) * sat;
    const lifted = (mixed - 128) * 1.1 + 128;
    const gamma = 255 * Math.pow(Math.max(0, lifted) / 255, 0.9);
    const levels = 14;
    const poster = Math.round((gamma / 255) * (levels - 1)) * (255 / (levels - 1));
    return Math.max(0, Math.min(255, Math.round(poster)));
  });
  return out;
}

async function avatarPixels(login) {
  try {
    const res = await fetch(`https://github.com/${login}.png?size=460`, {
      headers: { "User-Agent": "pixel-room-generator" },
    });
    if (!res.ok) throw new Error(`avatar ${res.status}`);
    const decoded = jpeg.decode(Buffer.from(await res.arrayBuffer()), { useTArray: true, formatAsRGBA: true });
    const n = 48;
    const { width, height, data } = decoded;
    const sx0 = 0;
    const sy0 = 0;
    const sw = width;
    const sh = height;
    const pixels = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const x0 = Math.floor((x * sw) / n);
        const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * sw) / n));
        const y0 = Math.floor((y * sh) / n);
        const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * sh) / n));
        let r = 0, g = 0, b = 0, count = 0;
        for (let sy = y0; sy < y1; sy++) {
          for (let sx = x0; sx < x1; sx++) {
            const i = (sy * width + sx) * 4;
            r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
          }
        }
        const cx = Math.min(width - 1, sx0 + Math.floor(((x + 0.5) * sw) / n));
        const cy = Math.min(height - 1, sy0 + Math.floor(((y + 0.5) * sh) / n));
        const ci = (cy * width + cx) * 4;
        const mix = 0.5;
        pixels.push(boost([
          data[ci] * mix + (r / count) * (1 - mix),
          data[ci + 1] * mix + (g / count) * (1 - mix),
          data[ci + 2] * mix + (b / count) * (1 - mix),
        ]));
      }
    }
    return { n, pixels };
  } catch (error) {
    console.warn(`Avatar unavailable (${error.message}); using the fallback sprite.`);
    return null;
  }
}

const SPRITE = [
  "....hhhhhh......", "...hhhhhhhh.....", "..hhhhhhhhhh....", "..hhsssssshhh...",
  "..hssessesssh...", "..hsssssssssh...", "..hssssbssssh...", "...hsssssssh....",
  "....hssssssh....", ".....ssssss.....", "....bbbbbbbb....", "...bbbbbbbbbb...",
  "..bbbbbbbbbbbb..", "..bb.bbbbbb.bb..", "..oo........oo..", "..oo........oo..",
];

function avatarBlock(av, x, y, size, t) {
  const pad = 6;
  let s = px(x + 5, y + 5, size, size, "#000000", 'opacity="0.35"');
  s += px(x, y, size, size, t.cream);
  s += px(x + pad, y + pad, size - pad * 2, size - pad * 2, t.panel2);
  if (!av) {
    const scale = 4, ox = x + (size - 16 * scale) / 2, oy = y + (size - 16 * scale) / 2;
    const colors = { h: "#2b2540", s: "#f2c39a", e: "#2b2540", b: t.accent, o: "#17142a" };
    SPRITE.forEach((row, r) => [...row].forEach((ch, c) => {
      if (colors[ch]) s += px(ox + c * scale, oy + r * scale, scale, scale, colors[ch]);
    }));
    return s;
  }
  const cell = (size - pad * 2) / av.n;
  s += `<g shape-rendering="crispEdges">`;
  av.pixels.forEach(([r, g, b], i) => {
    const cx = x + pad + (i % av.n) * cell;
    const cy = y + pad + Math.floor(i / av.n) * cell;
    s += `<rect x="${cx}" y="${cy}" width="${cell + 0.35}" height="${cell + 0.35}" fill="rgb(${r},${g},${b})"/>`;
  });
  s += `</g>`;
  return s;
}

/* --- sky / weather --- */
async function getSky() {
  const w = config.weather || {};
  if (w.lat != null && w.lon != null) {
    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.lat}&longitude=${w.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`);
      const cur = (await res.json()).current || {};
      const code = cur.weather_code ?? 0;
      const kind = code === 0 ? (cur.is_day ? "sun" : "moon")
        : code <= 3 ? "cloud" : code <= 48 ? "fog" : code <= 67 ? "rain"
        : code <= 77 ? "snow" : code <= 82 ? "rain" : "storm";
      const temp = Math.round(cur.temperature_2m);
      return {
        kind, night: !cur.is_day, temp, city: w.city || "your city",
        caption: `The window shows the sky over ${w.city || "you"} right now — ${temp}°C. The monitor scrolls your latest commits; the shelf holds a book for each language you write.`,
      };
    } catch (error) {
      console.warn(`Weather unavailable (${error.message}); using local day/night.`);
    }
  }
  const hour = new Date().getHours();
  const kind = hour >= 6 && hour < 18 ? "sun" : "moon";
  return {
    kind, night: kind === "moon", temp: null, city: "",
    caption: "The window follows your local time — day or night. The monitor scrolls your latest commits; the shelf holds a book for each language you write.",
  };
}

/* --- activity --- */
const iso = (d) => d.toISOString().slice(0, 10);

function streaks(days) {
  let best = 0, run = 0;
  for (const day of days) {
    run = day.contributionCount > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].contributionCount > 0) current++;
    else if (i === days.length - 1) continue;
    else break;
  }
  return { best, current };
}

async function publicContributions(login) {
  try {
    const res = await fetch(`https://github.com/users/${login}/contributions`, {
      headers: { "User-Agent": "pixel-room-generator" },
    });
    if (!res.ok) throw new Error(`contributions ${res.status}`);
    const html = await res.text();
    const dates = [...html.matchAll(/data-date="(\d{4}-\d{2}-\d{2})"/g)].map((m) => m[1]);
    const tips = [...html.matchAll(/<tool-tip[^>]*>([^<]+)<\/tool-tip>/g)].map((m) => m[1]);
    if (!dates.length) throw new Error("no contribution cells");
    const counts = dates.map((_, i) => {
      const match = (tips[i] || "").match(/^(\d+)\s+contributions?\b/);
      return match ? Number(match[1]) : 0;
    });
    // GitHub publishes the calendar as 7 weekday rows of 53 week columns.
    const cols = Math.ceil(dates.length / 7);
    const weeks = [];
    for (let col = 0; col < cols; col++) {
      const week = [];
      for (let row = 0; row < 7; row++) {
        const i = row * cols + col;
        if (i < dates.length) week.push({ date: dates[i], contributionCount: counts[i] });
      }
      if (week.length) weeks.push(week);
    }
    const days = weeks.flat();
    const { best, current } = streaks(days);
    return {
      weeks: weeks.slice(-52), days,
      commits: 0, prs: 0, best, current,
      total: counts.reduce((sum, n) => sum + n, 0),
      year: new Date().getUTCFullYear(), label: "LAST 52 WEEKS",
    };
  } catch (error) {
    console.warn(`Public contribution calendar unavailable (${error.message}); trying other sources.`);
    return null;
  }
}

async function publicCommitCount(login, repos) {
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 364);
    const counts = await Promise.all(repos.filter((r) => !r.archived).map(async (repo) => {
      const commits = await getJson(`/repos/${login}/${repo.name}/commits?author=${login}&since=${since.toISOString()}&per_page=100`);
      return Array.isArray(commits) ? commits.length : 0;
    }));
    return counts.reduce((sum, n) => sum + n, 0);
  } catch (error) {
    console.warn(`Commit count unavailable (${error.message}); using 0.`);
    return 0;
  }
}

async function publicPrCount(login) {
  try {
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 364);
    const query = encodeURIComponent(`author:${login} type:pr is:public created:>=${iso(since)}`);
    const result = await getJson(`/search/issues?q=${query}&per_page=1`);
    return Number(result.total_count) || 0;
  } catch (error) {
    console.warn(`Pull request count unavailable (${error.message}); using 0.`);
    return 0;
  }
}

async function activity(login, events, repos) {
  if (TOKEN) {
    try {
      const to = new Date();
      const from = new Date(to);
      from.setUTCDate(from.getUTCDate() - 364);
      const query = `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){contributionsCollection(from:$from,to:$to){totalCommitContributions,totalPullRequestContributions,contributionYears,contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}}`;
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { login, from: `${iso(from)}T00:00:00Z`, to: `${iso(to)}T23:59:59Z` } }),
      });
      const json = await res.json();
      if (json.errors) throw new Error(json.errors[0].message);
      const c = json.data.user.contributionsCollection;
      const weeks = c.contributionCalendar.weeks;
      const days = weeks.flatMap((w) => w.contributionDays);
      const { best, current } = streaks(days);
      return {
        weeks: weeks.slice(-52), days,
        commits: c.totalCommitContributions, prs: c.totalPullRequestContributions,
        best, current, total: days.reduce((sum, d) => sum + d.contributionCount, 0),
        year: c.contributionYears?.[0] || new Date().getUTCFullYear(),
        label: "LAST 52 WEEKS",
      };
    } catch (error) {
      console.warn(`GraphQL unavailable (${error.message}); using the public contribution calendar.`);
    }
  }

  const calendar = await publicContributions(login);
  if (calendar) {
    const [commits, prs] = await Promise.all([
      publicCommitCount(login, repos),
      publicPrCount(login),
    ]);
    return { ...calendar, commits, prs };
  }

  const counts = new Map();
  let commits = 0, prs = 0;
  for (const e of events) {
    const day = e.created_at.slice(0, 10);
    counts.set(day, (counts.get(day) || 0) + 1);
    if (e.type === "PushEvent") commits += e.payload?.commits?.length || 0;
    if (e.type === "PullRequestEvent") prs += 1;
  }
  const end = new Date();
  end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));
  const weeks = [];
  for (let w = 51; w >= 0; w--) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const day = new Date(end);
      day.setUTCDate(day.getUTCDate() - (w * 7) - (6 - d));
      const key = iso(day);
      week.push({ date: key, contributionCount: counts.get(key) || 0 });
    }
    weeks.push(week);
  }
  const days = weeks.flat();
  const { best, current } = streaks(days);
  return {
    weeks, days, commits, prs, best, current,
    total: days.reduce((sum, d) => sum + d.contributionCount, 0),
    year: new Date().getUTCFullYear(), label: "LAST 52 WEEKS",
  };
}

function wrap(value, max) {
  const words = String(value || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = `${line} ${word}`.trim();
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

/* --- cards --- */

function aboutCard(t, data, av) {
  const w = 900, h = 200;
  const name = config.name || data.user.name || config.username;
  let s = pixelText("> ABOUT", 36, 38, 2, t.accent);
  s += text(36, 88, name, 34, t.ink, 'font-weight="800" letter-spacing="-0.5"');
  const bio = wrap(config.quote, 62);
  bio.forEach((line, i) => { s += text(36, 120 + i * 20, line, 14, t.muted); });
  s += text(36, 166, `${config.location} · ${compact(data.user.followers)} followers · ${compact(data.user.public_repos)} repositories`, 13, t.faint);
  s += avatarBlock(av, 716, 26, 148, t);
  return panel(w, h, t, s);
}

function hudCard(t, data, act) {
  const w = 900, h = 158;
  const cells = [
    ["COMMITS", act.commits, t.accent],
    ["PULL REQUESTS", act.prs, t.cyan],
    ["STARS", data.totals.stars, t.amber],
    ["BEST STREAK", act.best, t.pink],
  ];
  let s = pixelText("> SIGNAL", 36, 36, 2, t.violet);
  cells.forEach(([label, value, color], i) => {
    const x = 36 + i * 216;
    s += text(x, 100, compact(value), 38, t.ink, 'font-weight="800"');
    s += text(x, 126, label, 10, t.muted, 'letter-spacing="1.6"');
    s += px(x, 138, 28, 3, color, 'opacity="0.9"');
    if (i < 3) s += px(x + 196, 74, 1, 66, t.border);
  });
  return panel(w, h, t, s);
}

function projectsHeader(t) {
  const w = 900, h = 82;
  let s = pixelText("> PROJECTS", 36, 28, 3, t.accent);
  const start = 36 + pixelWidth("> PROJECTS", 3) + 22;
  for (let x = start; x < 864; x += 14) s += px(x, 45, 7, 3, t.accent, 'opacity="0.35"');
  return panel(w, h, t, s, t.accent);
}

function identicon(seed, x, y, size, color, t) {
  let hash = 2166136261;
  for (const ch of String(seed)) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const cells = 5, cell = size / cells;
  let s = px(x, y, size, size, t.panel2, `stroke="${t.border}"`);
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < 3; c++) {
      if ((hash >>> ((r * 3 + c) % 29)) & 1) {
        s += px(x + c * cell, y + r * cell, cell, cell, color);
        if (c < 2) s += px(x + (cells - 1 - c) * cell, y + r * cell, cell, cell, color);
      }
    }
  }
  return s;
}

function projectCard(t, repo, index) {
  const w = 440, h = 202;
  const colors = [t.accent, t.cyan, t.amber, t.pink, t.violet];
  const color = colors[index % colors.length];
  let s = identicon(repo.name, 28, 28, 68, color, t);
  s += text(116, 52, clip(repo.name, 20), 19, t.ink, 'font-weight="700"');
  wrap(repo.description || "No description yet.", 44).forEach((line, i) => {
    s += text(116, 78 + i * 19, line, 13, t.muted);
  });
  s += px(28, 140, 384, 1, t.border);
  s += spriteGlyph(STAR, 28, 158, 2, t.amber);
  s += text(48, 172, compact(repo.stargazers_count), 13, t.ink);
  s += spriteGlyph(FORK, 104, 153, 2, t.cyan);
  s += text(126, 172, compact(repo.forks_count), 13, t.ink);
  s += px(354, 156, 8, 8, color);
  s += text(370, 166, clip(repo.language || "mixed", 10), 11, t.muted);
  return panel(w, h, t, s, color);
}

function moreCard(t, data) {
  const w = 440, h = 202;
  let s = `<rect x="9" y="9" width="${w - 18}" height="${h - 18}" rx="10" fill="none" stroke="${t.border}" stroke-width="2" stroke-dasharray="8 8"/>`;
  s += pixelText("MORE ON", 40, 56, 2, t.muted);
  s += pixelText("GITHUB", 40, 86, 4, t.accent);
  s += `<path d="M40 140h66v-10l22 16-22 16v-10H40z" fill="${t.cyan}"/>`;
  s += text(40, 180, `${compact(data.user.public_repos)} public repositories · @${config.username}`, 12, t.faint);
  return panel(w, h, t, s, t.cyan);
}

function activityCard(t, act) {
  const w = 900, h = 246;
  const weeks = act.weeks.slice(-26);
  const cell = 11, step = 14, x0 = 36, y0 = 94;
  let s = pixelText("> ACTIVITY", 36, 38, 2, t.accent);
  let lastMonth = -1, lastLabelX = -999;
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  weeks.forEach((week, wi) => {
    const month = new Date(`${week[0].date}T00:00:00Z`).getUTCMonth();
    const lx = x0 + wi * step;
    if (month !== lastMonth && lx - lastLabelX >= 30) {
      s += text(lx, y0 - 16, months[month], 9, t.faint, 'letter-spacing="0.5"');
      lastMonth = month;
      lastLabelX = lx;
    } else if (month !== lastMonth) {
      lastMonth = month;
    }
    week.forEach((day, di) => {
      const count = day.contributionCount;
      const color = !count ? t.cell0 : count <= 2 ? t.cell1 : count <= 5 ? t.cell2 : count <= 10 ? t.cell3 : t.cell4;
      s += px(x0 + wi * step, y0 + di * step, cell, cell, color, `<title>${day.date}: ${count} contributions</title>`);
    });
  });
  s += text(36, 226, "LESS", 9, t.faint);
  [t.cell0, t.cell1, t.cell2, t.cell3, t.cell4].forEach((color, i) => {
    s += px(72 + i * 16, 218, 11, 11, color);
  });
  s += text(160, 226, "MORE", 9, t.faint);

  const sx = 520;
  const rows = [
    ["CURRENT STREAK", `${act.current} days`],
    ["BEST STREAK", `${act.best} days`],
    ["THIS YEAR", nf.format(act.total)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 96 + i * 48;
    s += text(sx, y, label, 10, t.muted, 'letter-spacing="1.6"');
    s += text(sx, y + 26, value, 24, t.ink, 'font-weight="800"');
  });
  s += px(sx - 24, 76, 1, 146, t.border);
  return panel(w, h, t, s);
}

function activitySvg(t, act) {
  const w = 900, h = 246;
  const weeks = act.weeks.slice(-52);
  const cell = 11, step = 14, x0 = 36, y0 = 66;
  const cols = weeks.length || 1;
  const colors = [t.cell0, t.cell1, t.cell2, t.cell3, t.cell4];
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const reveal = "2.2";
  const begin = (i) => `${(i * Number(reveal) / cols).toFixed(3)}s`;
  const levelOf = (count) => count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
  const appear = (body, at) => `<g opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${at}" dur="0.001s" fill="freeze"/>${body}</g>`;

  let body = pixelText("> CONTRIBUTIONS", 36, 26, 2, t.accent);
  body += `<g opacity="1"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/>${pixelText("LIVE", 816, 28, 1, t.accent)}${px(808, 29, 4, 4, t.accent)}</g>`;

  let lastMonth = -1, lastX = -999;
  weeks.forEach((week, wi) => {
    const date = week?.[0]?.date;
    if (!date) return;
    const month = new Date(`${date}T00:00:00Z`).getUTCMonth();
    const lx = x0 + wi * step;
    if (month !== lastMonth && lx - lastX >= 28) {
      body += text(lx, 57, months[month], 9, t.faint, 'letter-spacing="0.5"');
      lastMonth = month;
      lastX = lx;
    } else if (month !== lastMonth) {
      lastMonth = month;
    }
  });

  weeks.forEach((week, wi) => {
    const wx = x0 + wi * step;
    week.slice(0, 7).forEach((day, di) => {
      const level = levelOf(Number(day?.contributionCount) || 0);
      const y = y0 + di * step;
      body += px(wx, y, cell, cell, t.bg);
      body += appear(px(wx, y, cell, cell, colors[level]), begin(wi));
      if (level > 0) body += appear(px(wx + 8, y + 8, 3, 3, colors[Math.max(0, level - 1)]), begin(wi));
    });
  });

  const lineX = x0 + cell + 2;
  const lineEnd = x0 + cols * step - 3;
  body += `<rect x="${lineX}" y="${y0 - 4}" width="2" height="${7 * step + 8}" fill="${t.accent}"><animate attributeName="x" from="${lineX}" to="${lineEnd}" dur="${reveal}s" fill="freeze"/><animate attributeName="opacity" from="1" to="0" begin="${reveal}s" dur="0.001s" fill="freeze"/></rect>`;
  body += `<rect x="${x0}" y="${y0 + 7 * step + 3}" width="${cols * step - 3}" height="2" fill="${t.accent}" opacity="0"><animate attributeName="opacity" from="0" to="1" begin="${reveal}s" dur="0.001s" fill="freeze"/></rect>`;

  body += text(36, 183, "LESS", 9, t.faint);
  colors.forEach((color, i) => { body += px(76 + i * 16, 172, 11, 11, color); });
  body += text(160, 183, "MORE", 9, t.faint);

  const totalText = String(act?.total ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  body += px(36, 190, 828, 1, t.border);
  body += text(36, 198, "TOTAL THIS YEAR", 10, t.muted, 'letter-spacing="1.6"');
  body += text(36, 222, totalText, 24, t.ink, 'font-weight="800"');
  body += text(248, 198, "CURRENT", 10, t.muted, 'letter-spacing="1.6"');
  body += text(248, 222, `${act?.current ?? 0} DAYS`, 24, t.accent, 'font-weight="800"');
  body += text(460, 198, "BEST", 10, t.muted, 'letter-spacing="1.6"');
  body += text(460, 222, `${act?.best ?? 0} DAYS`, 24, t.pink, 'font-weight="800"');
  body += text(672, 198, "YEAR", 10, t.muted, 'letter-spacing="1.6"');
  body += text(672, 222, String(act?.year ?? new Date().getUTCFullYear()), 24, t.cyan, 'font-weight="800"');
  body += px(36, 232, 828, 4, t.bg);
  body += `<rect x="36" y="232" width="0" height="4" fill="${t.accent}"><animate attributeName="width" from="0" to="828" dur="${reveal}s" fill="freeze"/><animate attributeName="opacity" from="1" to="0" begin="${reveal}s" dur="0.001s" fill="freeze"/></rect>`;

  return panel(w, h, t, body, t.accent);
}

/* --- the room --- */
function room(t, data, sky, messages) {
  const w = 900, h = 420;
  const isNight = sky.night ?? sky.kind === "moon";
  const bands = isNight ? t.skyNight : t.skyDay;
  const stars = isNight || sky.kind === "storm";
  const cloudColor = isNight ? "#6f68a8" : "#f2fbff";
  const languages = data.languages.slice(0, 9);
  const langColors = [t.accent, t.cyan, t.amber, t.pink, t.violet, "#f6a95f", "#71d29a", "#f28fb8", "#8ab4ff"];
  const name = (config.name || config.username).toUpperCase();
  const nameScale = name.length > 17 ? 2 : 3;
  const skyline = isNight ? "#080d1c" : "#43536e";
  const pcBody = "#343b50";

  let s = "";
  s += px(0, 0, w, 310, t.wall);
  for (let x = 0; x < w; x += 45) s += px(x, 0, 1, 310, t.wallLine);
  s += px(0, 300, w, 10, t.woodDark);
  s += px(0, 310, w, 110, t.floor);
  for (let y = 310; y < 420; y += 18) s += px(0, y, w, 1, t.floorLine);
  for (let x = 0; x < w; x += 90) s += px(x, 310, 1, 110, t.floorLine);

  // rug
  s += `<rect x="520" y="374" width="286" height="34" rx="6" fill="${t.panel2}" stroke="${t.border}"/>`;
  s += px(536, 382, 254, 4, t.violet, 'opacity="0.3"');
  s += px(536, 396, 254, 4, t.violet, 'opacity="0.3"');

  // window
  s += px(50, 60, 220, 160, t.woodDark);
  s += px(58, 68, 204, 144, bands[0]);
  bands.forEach((color, i) => { s += px(58, 68 + i * 36, 204, 36, color); });
  if (stars) {
    [[70, 78], [92, 96], [112, 76], [136, 88], [152, 110], [178, 74], [196, 96], [244, 78], [250, 148], [86, 158], [120, 166], [196, 172], [166, 158], [76, 118], [144, 132], [214, 166], [100, 136], [232, 120]].forEach(([x, y], i) => {
      const size = i % 4 === 0 ? 5 : 3;
      s += px(x, y, size, size, "#fff4d6", `<animate attributeName="opacity" values="0.25;1;0.25" dur="${2 + (i % 7) * 0.35}s" repeatCount="indefinite"/>`);
    });
  }
  if (isNight) {
    s += `<circle cx="228" cy="98" r="17" fill="#fff2c9"/>`;
    s += `<circle cx="222" cy="92" r="4" fill="#e6d9a8" opacity="0.7"/>`;
    s += `<circle cx="233" cy="101" r="3" fill="#e6d9a8" opacity="0.65"/>`;
    s += `<circle cx="224" cy="104" r="2" fill="#e6d9a8" opacity="0.5"/>`;
  } else {
    s += px(214, 86, 28, 28, t.amber);
    [[226, 72], [226, 116], [202, 94], [248, 94]].forEach(([x, y]) => s += px(x, y, 6, 6, t.amber));
  }

  // skyline at the bottom of the glass
  [[62, 20, 18], [84, 14, 30], [100, 24, 12], [128, 16, 26], [148, 22, 16], [174, 18, 34], [196, 26, 20], [226, 16, 28], [244, 20, 14]].forEach(([x, bw, bh], i) => {
    s += px(x, 212 - bh, bw, bh, skyline);
    for (let wy = 212 - bh + 6; wy < 204; wy += 9) {
      for (let wx = x + 4; wx < x + bw - 4; wx += 8) {
        if ((wx + wy + i) % 3 !== 0) s += px(wx, wy, 3, 4, isNight ? "#ffcf70" : "#ffe2a8", `opacity="${isNight ? "0.75" : "0.5"}"`);
      }
    }
  });

  if (["cloud", "fog", "storm", "rain"].includes(sky.kind)) {
    s += px(80, 108, 48, 10, cloudColor) + px(92, 100, 24, 10, cloudColor);
    s += px(170, 164, 42, 10, cloudColor) + px(182, 156, 20, 10, cloudColor);
  }
  if (sky.kind === "rain" || sky.kind === "storm") {
    for (let i = 0; i < 10; i++) s += px(72 + ((i * 41) % 180), 176 + ((i * 13) % 24), 3, 9, t.cyan, 'opacity="0.85"');
  }
  if (sky.kind === "snow") {
    for (let i = 0; i < 10; i++) s += px(72 + ((i * 41) % 180), 176 + ((i * 13) % 24), 5, 5, "#ffffff", 'opacity="0.9"');
  }
  if (sky.kind === "storm") s += `<path d="M112 172l9 0-5 14 10 0-18 24 7-18-9 0z" fill="${t.amber}"/>`;
  s += px(158, 68, 8, 144, t.woodDark);
  s += px(58, 136, 204, 8, t.woodDark);
  s += px(42, 220, 236, 12, t.wood);
  s += px(42, 232, 236, 4, t.woodDark);

  // hanging sign
  s += px(300, 44, 340, 58, "#000000", 'opacity="0.3"');
  s += px(296, 38, 340, 58, t.cream, `stroke="${t.creamInk}" stroke-width="3"`);
  const nameX = 296 + (340 - pixelWidth(name, nameScale)) / 2;
  s += pixelText(name, nameX, 38 + (58 - 7 * nameScale) / 2, nameScale, t.creamInk);
  s += px(318, 30, 4, 10, t.creamInk) + px(606, 30, 4, 10, t.creamInk);

  // shelf
  s += px(720, 70, 140, 226, t.woodDark);
  s += px(728, 78, 124, 210, t.bg);
  s += px(728, 78, 4, 210, t.wood);
  s += px(848, 78, 4, 210, t.wood);
  [150, 214, 278].forEach((y) => { s += px(728, y, 124, 8, t.wood); });
  const shelfBooks = languages.length ? languages.map((l) => l.name) : [];
  for (let i = 0; i < 9; i++) {
    const real = Boolean(shelfBooks[i]);
    const shelfRow = Math.floor(i / 3);
    const col = i % 3;
    const bw = 22 + (i % 3) * 3;
    const x = 736 + col * 39 + (26 - bw) / 2;
    const base = 150 + shelfRow * 64;
    const height = 38 + (i % 4) * 5;
    const color = langColors[(i + 2) % langColors.length];
    const opacity = real ? "" : 'opacity="0.32"';
    s += px(x, base - height, bw, height, color, opacity);
    s += px(x + 3, base - height + 4, 2, height - 9, "#ffffff", `opacity="${real ? "0.28" : "0.15"}"`);
    s += px(x, base - height, bw, 3, "#ffffff", `opacity="${real ? "0.2" : "0.12"}"`);
    s += px(x, base - 12, bw, 3, "#000000", 'opacity="0.18"');
  }

  // monitor
  s += px(320, 120, 330, 190, pcBody);
  s += px(320, 120, 330, 4, "#454e68");
  s += px(328, 128, 314, 160, t.screen);
  for (let y = 134; y < 286; y += 7) s += px(328, y, 314, 1, t.cyan, 'opacity="0.05"');
  s += px(328, 128, 314, 18, "#111a30");
  s += px(336, 133, 6, 6, t.pink) + px(348, 133, 6, 6, t.amber) + px(360, 133, 6, 6, t.accent);
  s += pixelText("LATEST COMMITS", 380, 134, 1, t.muted);
  s += px(612, 134, 8, 8, t.pink, '<animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/>');
  messages.slice(0, 5).forEach((line, i) => {
    s += mono(338, 168 + i * 22, clip(line, 46), 10, i === 0 ? t.amber : t.cyan);
  });
  s += mono(338, 278, "> _", 10, t.accent, '<animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite"/>');
  s += px(454, 310, 62, 14, pcBody);
  s += px(420, 324, 130, 8, pcBody);

  // desk
  s += px(290, 332, 570, 12, t.wood);
  s += px(290, 344, 570, 6, t.woodDark);
  s += px(312, 350, 12, 62, t.woodDark);
  s += px(828, 350, 12, 62, t.woodDark);

  // chair, pulled up to the desk
  s += px(376, 410, 82, 4, "#000000", 'opacity="0.22"');
  s += px(388, 320, 58, 66, t.woodDark);
  s += px(394, 326, 46, 54, t.wood);
  s += px(398, 332, 38, 4, t.woodDark);
  s += px(382, 380, 70, 10, t.woodDark);
  s += px(388, 390, 6, 20, t.woodDark);
  s += px(440, 390, 6, 20, t.woodDark);
  s += px(470, 320, 150, 12, "#2c2748");
  for (let x = 476; x < 614; x += 12) s += px(x, 323, 6, 5, t.muted, 'opacity="0.55"');
  s += px(670, 306, 26, 26, t.accent);
  s += px(696, 312, 8, 12, t.accent);
  s += px(670, 306, 26, 4, "#ffffff", 'opacity="0.3"');
  s += px(676, 292, 3, 10, "#ffffff", 'opacity="0.18"');
  s += px(682, 288, 3, 12, "#ffffff", 'opacity="0.14"');
  s += px(688, 294, 3, 8, "#ffffff", 'opacity="0.1"');
  // notebook + pen
  s += px(756, 314, 58, 18, t.cyan, 'opacity="0.85"');
  s += px(756, 314, 6, 18, t.cyan);
  s += px(768, 320, 34, 2, "#ffffff", 'opacity="0.5"');
  s += px(772, 326, 26, 2, "#ffffff", 'opacity="0.35"');
  s += px(792, 308, 30, 3, t.amber);

  // plant
  s += px(112, 294, 28, 16, t.woodDark);
  s += px(108, 290, 36, 5, t.wood);
  s += px(124, 262, 3, 30, "#3f7f52");
  s += px(104, 270, 16, 6, t.accent) + px(108, 266, 8, 4, t.accent);
  s += px(128, 254, 14, 6, t.cyan) + px(132, 250, 6, 4, t.cyan);
  s += px(114, 248, 12, 5, t.accent) + px(118, 244, 4, 4, t.accent);

  // clock
  s += `<circle cx="684" cy="128" r="22" fill="${t.cream}" stroke="${t.creamInk}" stroke-width="3"/>`;
  s += px(682, 112, 4, 16, t.creamInk) + px(684, 126, 12, 4, t.creamInk);
  s += px(681, 125, 6, 6, t.creamInk);

  // sleeping cat on the rug
  s += px(664, 368, 58, 16, t.amber);
  s += px(664, 380, 62, 6, t.amber);
  s += px(650, 354, 26, 22, t.amber);
  s += px(650, 348, 8, 8, t.amber) + px(666, 348, 8, 8, t.amber);
  s += px(652, 356, 6, 6, t.amber) + px(668, 356, 6, 6, t.amber);
  s += px(656, 364, 6, 2, t.creamInk) + px(664, 364, 6, 2, t.creamInk);
  s += px(661, 369, 3, 2, t.pink);
  s += px(678, 368, 4, 16, "#000000", 'opacity="0.14"');
  s += px(690, 368, 4, 16, "#000000", 'opacity="0.14"');
  s += px(716, 372, 18, 4, t.amber) + px(730, 360, 4, 16, t.amber);
  s += pixelText("Z", 704, 340, 1, t.muted, '<animate attributeName="opacity" values="0.2;1;0.2" dur="3s" repeatCount="indefinite"/>');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="14" fill="${t.wall}" stroke="${t.border}" stroke-width="2"/>
<clipPath id="room"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="13"/></clipPath>
<g clip-path="url(#room)">${s}</g>
</svg>`;
}

/* --- README --- */
function buildReadme(data, sky, act, links) {
  const linkRow = Object.entries(links).filter(([, url]) => url)
    .map(([key, url]) => `<a href="${esc(url)}">${esc(key.toUpperCase())}</a>`)
    .join(" · ") || `<a href="https://github.com/${esc(config.username)}">GITHUB</a>`;

  const cards = data.projects.map((repo, i) => {
    const link = `<a href="${esc(repo.html_url)}"><img src="./assets/project-${i}.svg" width="49%" alt="${esc(repo.name)} — ${esc(clip(repo.description || "project", 70))}" /></a>`;
    return i % 2 === 1 ? `${link}\n` : `${link} `;
  }).join("");
  const more = data.projects.length % 2 === 1
    ? `<a href="https://github.com/${esc(config.username)}?tab=repositories"><img src="./assets/more-card.svg" width="49%" alt="More repositories on GitHub" /></a>`
    : "";

  return `<picture>
  <source media="(prefers-color-scheme: light)" srcset="./assets/pixel-room-light.svg" />
  <img src="./assets/pixel-room-dark.svg" width="100%" alt="${esc(config.name)}'s pixel room" />
</picture>

<p><sub>${esc(sky.caption)}</sub></p>

<p>${linkRow}</p>

<p><img src="./assets/studio-about-v2.svg" width="100%" alt="About ${esc(config.name)}" /></p>

<p><img src="./assets/pixel-hud.svg" width="100%" alt="Commits, pull requests, stars and best streak" /></p>

<p><img src="./assets/signal-play.gif" width="100%" alt="Animated signal mini-game" /></p>

<p><img src="./assets/projects-header.svg" width="100%" alt="Projects" /></p>

<p>
${cards}${more}</p>

<p><img src="./assets/contribution-activity.svg" width="100%" alt="Animated contribution activity" /></p>

<p><sub>${esc((config.name || config.username).toUpperCase())}'S PIXEL ROOM · drawn and generated locally from public GitHub data</sub></p>

<!-- Generated by scripts/generate.mjs. Edit config.mjs instead of this file. -->
`;
}

/* --- main --- */
async function main() {
  mkdirSync(ASSETS, { recursive: true });
  const login = config.username;
  const [user, repos, events] = await Promise.all([
    getJson(`/users/${login}`),
    getJson(`/users/${login}/repos?per_page=100&sort=updated&type=owner`),
    getJson(`/users/${login}/events/public?per_page=100`),
  ]);

  const usable = repos.filter((r) => !r.archived && r.name !== login);
  const ranked = [...usable].sort((a, b) =>
    b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at));
  const featured = config.featuredRepos.map((name) => ranked.find((r) => r.name === name)).filter(Boolean);
  const projects = [...featured, ...ranked.filter((r) => !featured.includes(r))].slice(0, config.projectCount);

  const languageMap = new Map();
  for (const repo of usable) {
    if (repo.language) languageMap.set(repo.language, (languageMap.get(repo.language) || 0) + 1);
  }
  const languages = [...languageMap].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  const totals = {
    stars: usable.reduce((sum, r) => sum + r.stargazers_count, 0),
    forks: usable.reduce((sum, r) => sum + r.forks_count, 0),
  };
  const data = { user, repos: ranked, projects, languages, totals };
  const [sky, act, av] = await Promise.all([getSky(), activity(login, events, repos), avatarPixels(login)]);

  const messages = events.filter((e) => e.type === "PushEvent")
    .flatMap((e) => (e.payload?.commits || []).map((c) => clip(c.message.split("\n")[0], 46)))
    .slice(0, 5);
  if (messages.length < 5) {
    const fallback = [
      "$ ls ~/projects",
      ...ranked.slice(0, 3).map((r) => `${clip(r.name.toLowerCase(), 18).padEnd(18)} ${r.language || "—"}`),
      "> pick one and ship it",
    ];
    for (const line of fallback) {
      if (messages.length >= 5) break;
      messages.push(line);
    }
  }

  writeFileSync(join(ASSETS, "pixel-room-dark.svg"), room(theme("dark"), data, sky, messages));
  writeFileSync(join(ASSETS, "pixel-room-light.svg"), room(theme("light"), data, sky, messages));
  writeFileSync(join(ASSETS, "studio-about-v2.svg"), aboutCard(theme("dark"), data, av));
  writeFileSync(join(ASSETS, "pixel-hud.svg"), hudCard(theme("dark"), data, act));
  writeFileSync(join(ASSETS, "contribution-activity.svg"), activitySvg(theme("dark"), act));
  writeFileSync(join(ASSETS, "projects-header.svg"), projectsHeader(theme("dark")));
  projects.forEach((repo, i) => {
    writeFileSync(join(ASSETS, `project-${i}.svg`), projectCard(theme("dark"), repo, i));
  });
  writeFileSync(join(ASSETS, "more-card.svg"), moreCard(theme("dark"), data));
  writeAnimations({ act, data, outDir: ASSETS });
  writeFileSync(join(ROOT, "README.md"), buildReadme(data, sky, act, config.links));

  const count = readdirSync(ASSETS).filter((f) => /\.(svg|gif)$/.test(f)).length;
  console.log(`Wrote README.md and ${count} assets for @${login}.`);
  console.log(`Window: ${sky.kind} · avatar: ${av ? "pixelated" : "fallback"} · ${projects.length} project cards.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
