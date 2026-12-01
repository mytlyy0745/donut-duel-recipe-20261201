// donut-duel-recipe-20261201 — make.fun text entry.
// Reads the donut recipe from entry.txt next to this script, checks it
// against the competition gate (/output/entry.txt must be UTF-8 text of
// 1-1000 characters, not only whitespace), and writes it to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output). It then reads the
// output back and verifies it is byte-identical to the entry.
// Node 22, standard library only, deterministic.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_CHARS = 1000;
const SOURCE_FILE = "entry.txt";
const OUTPUT_FILE = "entry.txt";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, SOURCE_FILE);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, OUTPUT_FILE);

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

let raw;
try {
  raw = readFileSync(sourcePath);
} catch (err) {
  fail(`cannot read ${SOURCE_FILE} next to main.ts: ${err.message}`);
}

// Strict UTF-8 decode: a lone surrogate or bad byte sequence throws,
// so invalid UTF-8 is rejected instead of silently replaced.
let text;
try {
  text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
} catch (err) {
  fail(`${SOURCE_FILE} is not valid UTF-8: ${err.message}`);
}

const charCount = [...text].length;
if (charCount < 1 || charCount > MAX_CHARS) {
  fail(`entry is ${charCount} characters, gate requires 1-${MAX_CHARS}`);
}
if (text.trim().length === 0) {
  fail("entry is only whitespace");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, raw);

const written = readFileSync(outPath);
if (!written.equals(raw)) {
  fail(`${outPath} differs from ${SOURCE_FILE} after writing`);
}
// Verify the gate on the written file itself, not just the source: decode
// it back and recount, so a write that silently changed the text (a
// newline conversion, a truncated flush) is caught here, not by the grader.
let writtenText;
try {
  writtenText = new TextDecoder("utf-8", { fatal: true }).decode(written);
} catch (err) {
  fail(`${outPath} is not valid UTF-8 after writing: ${err.message}`);
}
const writtenChars = [...writtenText].length;
if (writtenChars !== charCount) {
  fail(`${outPath} has ${writtenChars} characters, expected ${charCount}`);
}
console.log(`wrote ${outPath} (${charCount} characters)`);
