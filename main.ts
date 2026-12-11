import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The letter is built from four named paragraphs, so the composition
// is visible and checkable instead of one opaque string — one short
// letter to a friend after their first crypto mistake:
// - greeting: a plain "Hey,";
// - feeling: name how the mistake feels (hollow, embarrassed) and
//   confess the writer has been there the same way — bought the top,
//   sold the bottom, told no one for a month;
// - lesson: the single honest lesson worth keeping — if losing it
//   changes how you sleep, you put in too much. Not charts, not
//   timing; that is the whole rule;
// - encouragement: the mistake is survivable, the friend is capable,
//   and the letter ends on something to hold on to — the friend told
//   someone, which already puts them ahead of where the writer was.
// Warmth beats cleverness: no market explainer, no stack of tips,
// just one friend who has been there talking to another.
const GREETING = "Hey,";
const FEELING =
  "First, breathe. That hollow, embarrassed feeling in your stomach? " +
  "Everyone who has touched crypto knows it by name. I lost my first " +
  "chunk the same way — bought the top, sold the bottom, told no one " +
  "for a month.";
const LESSON =
  "The one thing that actually stuck: if losing it changes how you " +
  "sleep, you put in too much. That's the whole rule. Not charts, " +
  "not timing — just that.";
const ENCOURAGEMENT =
  "You haven't blown your shot. You've paid the cheapest tuition " +
  "this market ever charges. Next time, an amount you'd shrug at. " +
  "And hey — you told me. That already puts you ahead of where I was.";

// The paragraphs in order: the composition is a single join on blank
// lines, so no paragraph can be dropped, duplicated, or reordered by
// accident.
const PARAGRAPHS: readonly string[] = [
  GREETING,
  FEELING,
  LESSON,
  ENCOURAGEMENT,
];

function buildLetter(): string {
  return PARAGRAPHS.join("\n\n");
}

// Entry gate: /output/entry.txt must be UTF-8 text of 1 to 700
// characters, not only white space. Multi-line text is allowed —
// the gate sets a character cap only, no single-line rule. This
// letter is 561 chars.
const MIN_CHARS = 1;
const MAX_CHARS = 700;

const LETTER = buildLetter();

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function outputDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

function validate(letter: string): void {
  if (letter.length < MIN_CHARS || letter.length > MAX_CHARS) {
    fail(`entry is ${letter.length} chars, gate is ${MIN_CHARS}-${MAX_CHARS}`);
  }
  if (letter.trim().length === 0) {
    fail("entry must not be blank");
  }
  // The paragraphs must compose exactly: the letter is nothing more
  // and nothing less than the paragraphs joined with blank lines, in
  // order, each appearing exactly once. A startsWith check would let
  // trailing junk or a duplicated paragraph slip through the length gate.
  if (letter !== buildLetter()) {
    fail("entry is not exactly the composed paragraphs");
  }
  // Exactly four paragraphs, separated by single blank lines, in
  // array order: walk the letter paragraph by paragraph so a
  // reordered or repeated paragraph fails.
  const parts = letter.split("\n\n");
  if (parts.length !== PARAGRAPHS.length) {
    fail(`entry must have exactly ${PARAGRAPHS.length} paragraphs`);
  }
  for (let i = 0; i < PARAGRAPHS.length; i++) {
    if (parts[i] !== PARAGRAPHS[i]) {
      fail(`entry paragraph ${i + 1} does not match`);
    }
  }
  // No triple newlines and no trailing newline: the letter ends on
  // its last word, with exactly one blank line between paragraphs.
  if (letter.includes("\n\n\n")) {
    fail("entry must not contain a double blank line");
  }
  if (letter.endsWith("\n")) {
    fail("entry must not end with a newline");
  }
  // No line may carry trailing whitespace.
  for (const line of letter.split("\n")) {
    if (line !== line.trimEnd()) {
      fail("entry line has trailing whitespace");
    }
  }
  // The letter must hold its anchors: the greeting, the named
  // feeling, the one lesson, and the encouragement to keep going.
  if (!letter.startsWith("Hey,")) {
    fail("entry must open as a letter to a friend");
  }
  if (!letter.includes("hollow, embarrassed feeling")) {
    fail("entry must name how the mistake feels");
  }
  if (!letter.includes("changes how you sleep")) {
    fail("entry must hold the one lesson: the sleep test");
  }
  if (!letter.includes("ahead of where I was")) {
    fail("entry must end on encouragement to keep going");
  }
  // Exactly one lesson: the word "lesson" never appears, and the
  // letter must not stack advice — one "rule" only.
  if (letter.split("rule").length - 1 !== 1) {
    fail("entry must state exactly one rule");
  }
}

function main(): void {
  validate(LETTER);
  const dir = outputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, "entry.txt");
  writeFileSync(target, LETTER, "utf8");
  const written = readFileSync(target, "utf8");
  if (written !== LETTER) {
    fail("read-back mismatch: entry.txt does not hold the letter");
  }
  console.log(`wrote ${LETTER.length} chars to ${target}`);
}

main();
