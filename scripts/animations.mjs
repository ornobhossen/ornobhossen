// Original animated pixel cards for the profile README.
// Everything here (font, sprites, motion) is drawn from scratch in this repo.

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import gifenc from "gifenc";
const { GIFEncoder } = gifenc;

/* --- fixed palette, matching the existing dark cards --- */
const HEX = [
  "#0b0d14", // 0  outside
  "#11141d", // 1  panel
  "#161a26", // 2  panel raised
  "#252b3b", // 3  border
  "#e6edf3", // 4  ink
  "#8b949e", // 5  muted
  "#5b6373", // 6  faint
  "#7ee787", // 7  accent
  "#79c0ff", // 8  cyan
  "#e3b341", // 9  amber
  "#ff7b92", // 10 pink
  "#bc8cff", // 11 violet
  "#161b22", // 12 cell 0
  "#0e4429", // 13 cell 1
  "#006d32", // 14 cell 2
  "#26a641", // 15 cell 3
  "#39d353", // 16 cell 4
  "#c9ffd9", // 17 highlight
  "#0a1510", // 18 playfield
  "#123322", // 19 grid line
  "#0e1118", // 20 deep shade
];

const IDX = Object.fromEntries(HEX.map((hex, i) => [hex, i]));
const RGB = HEX.map((hex) => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]);

const C = {
  bg: HEX[0], panel: HEX[1], raised: HEX[2], border: HEX[3],
  ink: HEX[4], muted: HEX[5], faint: HEX[6],
  accent: HEX[7], cyan: HEX[8], amber: HEX[9], pink: HEX[10], violet: HEX[11],
  cell: [HEX[12], HEX[13], HEX[14], HEX[15], HEX[16]],
  glow: HEX[17], field: HEX[18], grid: HEX[19], shade: HEX[20],
};

/* --- tiny 5x7 bitmap font --- */
const FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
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
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  3: ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  6: ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
  ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

const STAR = [
  "...1...",
  "...1...",
  "1111111",
  ".11111.",
  "..111..",
  ".11.11.",
  "1.....1",
];

/* --- minimal pixel canvas --- */
class Canvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.pixels = new Uint8Array(width * height);
    this.pixels.fill(IDX[C.bg]);
  }

  rect(x, y, w, h, color) {
    const value = IDX[color];
    if (value === undefined) throw new Error(`Unknown color ${color}`);
    const x0 = Math.max(0, Math.round(x));
    const y0 = Math.max(0, Math.round(y));
    const x1 = Math.min(this.width, Math.round(x + w));
    const y1 = Math.min(this.height, Math.round(y + h));
    for (let yy = y0; yy < y1; yy++) {
      this.pixels.fill(value, yy * this.width + x0, yy * this.width + x1);
    }
  }

  roundRect(x, y, w, h, radius, color) {
    for (let yy = 0; yy < h; yy++) {
      let inset = 0;
      if (yy < radius) {
        const dy = radius - yy - 0.5;
        inset = Math.max(0, Math.round(radius - Math.sqrt(Math.max(0, radius * radius - dy * dy))));
      } else if (yy >= h - radius) {
        const dy = yy - (h - radius - 1) - 0.5;
        inset = Math.max(0, Math.round(radius - Math.sqrt(Math.max(0, radius * radius - dy * dy))));
      }
      this.rect(x + inset, y + yy, w - inset * 2, 1, color);
    }
  }

  card(w, h, accent) {
    this.roundRect(0, 0, w, h, 11, C.border);
    this.roundRect(1, 1, w - 2, h - 2, 10, C.panel);
    this.rect(24, 1, w - 48, 2, accent);
  }

  text(value, x, y, scale, color) {
    let cx = x;
    for (const char of String(value).toUpperCase()) {
      const glyph = FONT[char] || FONT[" "];
      glyph.forEach((row, ry) => {
        for (let bx = 0; bx < row.length; bx++) {
          if (row[bx] === "1") this.rect(cx + bx * scale, y + ry * scale, scale, scale, color);
        }
      });
      cx += 6 * scale;
    }
    return cx;
  }

  sprite(rows, x, y, scale, colors) {
    rows.forEach((row, ry) => {
      for (let cx = 0; cx < row.length; cx++) {
        const color = colors[row[cx]];
        if (color) this.rect(x + cx * scale, y + ry * scale, scale, scale, color);
      }
    });
  }
}

function encode(frames, width, height, delay, file, repeat = 0) {
  const gif = GIFEncoder();
  frames.forEach((pixels, i) => {
    gif.writeFrame(pixels, width, height, {
      palette: i === 0 ? RGB : undefined,
      delay,
      repeat,
    });
  });
  gif.finish();
  writeFileSync(file, Buffer.from(gif.bytes()));
}

/* --- contribution heatmap card --- */
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function contributionFrames(act) {
  const width = 900, height = 246, total = 52;
  const rawWeeks = Array.isArray(act?.weeks) ? act.weeks : [];
  const weeks = rawWeeks.slice(-total).map((week) => Array.isArray(week) ? week : (week?.contributionDays || []));
  const cols = weeks.length || 1;
  const step = 14;
  const cell = 11;
  const gridWidth = cols * step;
  const x0 = 36 + Math.max(0, Math.floor((total * step - gridWidth) / 2));
  const y0 = 66;
  const frames = [];

  for (let frame = 0; frame < 40; frame++) {
    const revealFrames = 22;
    const reveal = Math.min(cols, Math.floor(frame / revealFrames * cols));
    const done = frame >= revealFrames;
    const liveOn = done || frame % 8 < 4;
    const canvas = new Canvas(width, height);
    canvas.card(width, height, C.accent);
    canvas.text("> CONTRIBUTIONS", 36, 26, 2, C.accent);
    canvas.text("LIVE", 816, 28, 1, liveOn ? C.accent : C.faint);
    canvas.rect(808, 29, 4, 4, liveOn ? C.accent : C.faint);

    // Month markers, drawn before the cells.
    let lastMonth = -1, lastX = -999;
    weeks.forEach((week, wi) => {
      if (!week.length) return;
      const date = week[0].date;
      if (!date) return;
      const month = new Date(`${date}T00:00:00Z`).getUTCMonth();
      const lx = x0 + wi * step;
      if (month !== lastMonth && lx - lastX >= 28) {
        canvas.text(MONTHS[month], lx, 50, 1, C.faint);
        lastMonth = month;
        lastX = lx;
      } else if (month !== lastMonth) {
        lastMonth = month;
      }
    });

    // A thin line wipes left to right; columns behind it fade in like a loading picture.
    weeks.forEach((week, wi) => {
      const wx = x0 + wi * step;
      const shown = done || wi < reveal;
      week.slice(0, 7).forEach((day, di) => {
        const count = Number(day?.contributionCount) || 0;
        const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4;
        canvas.rect(wx, y0 + di * step, cell, cell, shown ? C.cell[level] : C.shade);
        if (shown && level > 0) canvas.rect(wx + 8, y0 + di * step + 8, 3, 3, C.cell[Math.max(0, level - 1)]);
      });
    });

    if (!done && reveal < cols) {
      const lineX = x0 + reveal * step + cell + 2;
      canvas.rect(lineX, y0 - 4, 2, 7 * step + 8, C.glow);
      canvas.rect(lineX, y0 - 4, 2, 3, C.accent);
    } else {
      canvas.rect(x0, y0 + 7 * step + 3, cols * step - 3, 2, C.accent);
    }

    canvas.text("LESS", 36, 174, 1, C.faint);
    C.cell.forEach((color, i) => canvas.rect(76 + i * 16, 172, 11, 11, color));
    canvas.text("MORE", 166, 174, 1, C.faint);

    // Bottom readout, below the full-year grid.
    canvas.rect(36, 190, 828, 1, C.border);
    canvas.text("TOTAL THIS YEAR", 36, 198, 1, C.muted);
    const totalText = String(act?.total ?? 0).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    canvas.text(totalText, 36, 210, 2, frame % 14 < 2 ? C.accent : C.ink);
    canvas.text("CURRENT", 248, 198, 1, C.muted);
    canvas.text(`${act?.current ?? 0} DAYS`, 248, 210, 2, C.accent);
    canvas.text("BEST", 460, 198, 1, C.muted);
    canvas.text(`${act?.best ?? 0} DAYS`, 460, 210, 2, C.pink);
    canvas.text("YEAR", 672, 198, 1, C.muted);
    canvas.text(String(act?.year ?? new Date().getUTCFullYear()), 672, 210, 2, C.cyan);
    canvas.rect(36, 232, 828, 4, C.shade);
    if (!done) canvas.rect(36, 232, Math.round(reveal / cols * 828), 4, C.accent);

    frames.push(canvas.pixels);
  }
  return { frames, width, height, delay: 90 };
}

/* --- signal mini-game card --- */
const ROCKET = [
  ".....1.....",
  "....121....",
  "...12221...",
  "..1223221..",
  ".112232211.",
  "1122222211.",
  ".112232211.",
  "..1223221..",
  "...12221...",
  "....121....",
  ".....1.....",
];

function signalFrames() {
  const width = 900, height = 120, count = 32;
  const frames = [];
  const stars = [
    [190, 80], [322, 66], [452, 86], [586, 70], [720, 82],
  ];

  for (let frame = 0; frame < count; frame++) {
    const canvas = new Canvas(width, height);
    canvas.card(width, height, C.violet);
    canvas.text("> PLAY", 36, 20, 2, C.violet);

    // Scrolling playfield.
    canvas.rect(36, 48, 828, 56, C.field);
    const drift = (frame * 3) % 16;
    for (let x = 36 + drift; x < 864; x += 16) canvas.rect(x, 48, 1, 56, C.grid);
    for (let y = 58; y < 104; y += 12) canvas.rect(36, y, 828, 1, C.grid);
    canvas.rect(36, 48, 828, 2, C.violet);
    canvas.rect(36, 102, 828, 2, C.border);

    const shipX = 66 + frame * 23;
    const nose = shipX + 18;
    const collected = stars.filter(([sx]) => nose >= sx).length;

    stars.forEach(([sx, sy], i) => {
      if (nose >= sx) {
        // Burst only on the frame the ship actually crosses the star.
        if (nose - 23 < sx) {
          const pop = (frame + i) % 3;
          canvas.rect(sx - 2, sy - 2 + pop, 11, 3, C.glow);
          canvas.rect(sx + 2, sy - 6 + pop, 3, 11, C.glow);
        }
      } else {
        canvas.sprite(STAR, sx, sy, 1, { "1": i % 2 ? C.accent : C.amber });
      }
    });

    // Animated exhaust.
    const flame = 8 + (frame % 3) * 3;
    for (let i = 0; i < flame; i++) {
      const thickness = i < 3 ? 6 : i < 7 ? 4 : 2;
      const color = i < flame / 2 ? C.accent : C.amber;
      canvas.rect(shipX - 3 - i, 71, 2, thickness, color);
      if (i % 2 === 0) canvas.rect(shipX - 3 - i, 70 + Math.floor(thickness / 2), 1, 2, C.ink);
    }

    canvas.sprite(ROCKET, shipX, 62, 2, { "1": C.cyan, "2": C.ink, "3": C.amber });

    canvas.text("SCORE", 642, 22, 1, C.muted);
    canvas.text(String(collected).padStart(3, "0"), 690, 18, 2, C.amber);
    canvas.text("SIGNAL", 800, 22, 1, frame % 10 < 6 ? C.accent : C.faint);
    canvas.rect(792, 23, 4, 4, frame % 10 < 6 ? C.accent : C.faint);

    frames.push(canvas.pixels);
  }
  return { frames, width, height, delay: 80 };
}

export function writeAnimations({ act, data, outDir }) {
  const contribution = contributionFrames(act);
  // Play the loading sequence once, then hold on the finished frame.
  encode(contribution.frames, contribution.width, contribution.height, contribution.delay,
    join(outDir, "contribution-activity.gif"), -1);

  const signal = signalFrames();
  encode(signal.frames, signal.width, signal.height, signal.delay,
    join(outDir, "signal-play.gif"));

  const total = String(data?.totals?.stars ?? 0);
  console.log(`Wrote signal GIF (${signal.frames.length} frames) and contribution fallback GIF (${contribution.frames.length} frames) · ${total} stars`);
}
