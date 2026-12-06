// Builds /assets/fonts/display.woff2, the Chinese display face used for titles.
//
// Source: Smiley Sans (得意黑) v2.0.1, SIL Open Font License 1.1, see
// fonts/SmileySans-LICENSE.txt. The font has Reserved Font Names, so the subset
// produced here is a Modified Version and is renamed "DZ Display"; copyright
// and licence notices are kept in its name table.
//
// The subset covers every character that can appear in a display role: the
// templates and data files, plus each post's title, category and tags. It is
// rebuilt only when that character set changes.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const yaml = require("js-yaml");

const ROOT = path.join(__dirname, "..");
const SOURCE = path.join(ROOT, "fonts", "SmileySans-Oblique.woff2");
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
const PUNCT = "，。、：；！？「」『』（）《》〈〉【】“”‘’—…·～";

function walk(dir, test, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, test, out);
    else if (test(full)) out.push(full);
  }
  return out;
}

function collectDisplayText() {
  const chars = new Set();
  const add = (value) => { for (const ch of String(value || "")) if (ch.codePointAt(0) > 0x7f) chars.add(ch); };
  const src = path.join(ROOT, "src");
  for (const file of walk(src, (f) => /\.(liquid|ya?ml)$/.test(f))) add(fs.readFileSync(file, "utf8"));
  for (const file of walk(path.join(src, "content", "posts"), (f) => f.endsWith(".md"))) {
    const match = fs.readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!match) continue;
    let data = {};
    try { data = yaml.load(match[1]) || {}; } catch (e) { continue; }
    if (data.draft) continue;
    add(data.title); add(data.category);
    for (const tag of [].concat(data.tags || [])) add(tag);
  }
  return ASCII + PUNCT + [...chars].sort().join("");
}

// --- minimal SFNT helpers -------------------------------------------------
const pad4 = (n) => (n + 3) & ~3;
function checksum(buf) {
  const padded = Buffer.alloc(pad4(buf.length));
  buf.copy(padded);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) sum = (sum + padded.readUInt32BE(i)) >>> 0;
  return sum;
}

function buildNameTable(records) {
  const enc = records.map(([id, text]) => ({ id, data: Buffer.from(text, "utf16le").swap16() }));
  const header = 6 + enc.length * 12;
  const out = Buffer.alloc(header + enc.reduce((n, r) => n + r.data.length, 0));
  out.writeUInt16BE(0, 0);
  out.writeUInt16BE(enc.length, 2);
  out.writeUInt16BE(header, 4);
  let offset = 0;
  enc.forEach((r, i) => {
    const at = 6 + i * 12;
    out.writeUInt16BE(3, at); out.writeUInt16BE(1, at + 2); out.writeUInt16BE(0x409, at + 4);
    out.writeUInt16BE(r.id, at + 6); out.writeUInt16BE(r.data.length, at + 8); out.writeUInt16BE(offset, at + 10);
    r.data.copy(out, header + offset);
    offset += r.data.length;
  });
  return out;
}

function replaceTable(font, tag, data) {
  const numTables = font.readUInt16BE(4);
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const at = 12 + i * 16;
    const t = font.toString("latin1", at, at + 4);
    const offset = font.readUInt32BE(at + 8), length = font.readUInt32BE(at + 12);
    tables.push({ tag: t, data: t === tag ? data : Buffer.from(font.subarray(offset, offset + length)) });
  }
  tables.sort((a, b) => (a.tag < b.tag ? -1 : 1));
  const head = tables.find((t) => t.tag === "head");
  head.data.writeUInt32BE(0, 8);
  const dirSize = 12 + tables.length * 16;
  const out = Buffer.alloc(dirSize + tables.reduce((n, t) => n + pad4(t.data.length), 0));
  font.copy(out, 0, 0, 12);
  let offset = dirSize;
  tables.forEach((t, i) => {
    const at = 12 + i * 16;
    out.write(t.tag, at, "latin1");
    out.writeUInt32BE(checksum(t.data), at + 4);
    out.writeUInt32BE(offset, at + 8);
    out.writeUInt32BE(t.data.length, at + 12);
    t.data.copy(out, offset);
    t.offset = offset;
    offset += pad4(t.data.length);
  });
  out.writeUInt32BE((0xb1b0afba - checksum(out)) >>> 0, head.offset + 8);
  return out;
}

async function buildDisplayFont(text) {
  const subsetFont = require("subset-font");
  const fontverter = require("fontverter");
  const sfnt = await subsetFont(fs.readFileSync(SOURCE), text, { targetFormat: "sfnt" });
  const id = crypto.createHash("sha1").update(text).digest("hex").slice(0, 10);
  const name = buildNameTable([
    [0, "Copyright (c) 2022--2024, atelierAnchor <https://atelier-anchor.com>, with Reserved Font Name <Smiley> and <得意黑>. Modified (subset and renamed) for blog.dztang.net."],
    [1, "DZ Display"],
    [2, "Regular"],
    [3, "DZ Display Regular " + id],
    [4, "DZ Display Regular"],
    [5, "Version 2.001; subset " + id],
    [6, "DZDisplay-Regular"],
    [13, "This Font Software is licensed under the SIL Open Font License, Version 1.1."],
    [14, "https://openfontlicense.org"],
  ]);
  return fontverter.convert(replaceTable(Buffer.from(sfnt), "name", name), "woff2");
}

let lastHash = "";
async function writeDisplayFont(outputDir) {
  const text = collectDisplayText();
  const hash = crypto.createHash("sha1").update(text).digest("hex");
  const target = path.join(outputDir, "assets", "fonts", "display.woff2");
  if (hash === lastHash && fs.existsSync(target)) return;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, await buildDisplayFont(text));
  lastHash = hash;
}

module.exports = { collectDisplayText, buildDisplayFont, writeDisplayFont };

if (require.main === module) {
  writeDisplayFont(path.join(ROOT, "_site")).then(() => {
    const size = fs.statSync(path.join(ROOT, "_site", "assets", "fonts", "display.woff2")).size;
    console.log("display.woff2 · " + collectDisplayText().length + " glyphs · " + (size / 1024).toFixed(1) + " KB");
  });
}
