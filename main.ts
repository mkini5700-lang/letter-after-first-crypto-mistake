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

// The letter is pinned to its exact shape, not just the gate: any
// edit to a paragraph — a dropped word, an added sentence — changes
// the length or the line count and must fail here rather than ship
// a different letter. Pinned from the verified output: 561 chars,
// 7 lines (one per paragraph plus three blank separators), no
// paragraph longer than 300 chars, no double spaces anywhere.
const EXPECTED_CHARS = 561;
const EXPECTED_LINES = 7;
const MAX_PARAGRAPH_CHARS = 300;

// One anchor per paragraph, checked in order: each beat of the
// letter must carry the phrase that makes it that beat, so a
// paragraph swapped for a generic line cannot pass.
const ANCHORS: readonly { paragraph: number; phrase: string }[] = [
  { paragraph: 1, phrase: "Hey," },
  { paragraph: 2, phrase: "hollow, embarrassed feeling" },
  { paragraph: 3, phrase: "changes how you sleep" },
  { paragraph: 4, phrase: "ahead of where I was" },
];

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
  // The pinned shape: exact length and exact line count, so the
  // letter that ships is the letter that was written — nothing
  // added, nothing cut.
  if (letter.length !== EXPECTED_CHARS) {
    fail(`entry is ${letter.length} chars, expected exactly ${EXPECTED_CHARS}`);
  }
  if (letter.split("\n").length !== EXPECTED_LINES) {
    fail(`entry must have exactly ${EXPECTED_LINES} lines`);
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
  // Each paragraph on its own terms: non-blank, no stray whitespace
  // at either end, and short enough that no beat can turn into a
  // second letter of its own.
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.trim().length === 0) {
      fail(`entry paragraph ${i + 1} must not be blank`);
    }
    if (part !== part.trim()) {
      fail(`entry paragraph ${i + 1} has leading or trailing whitespace`);
    }
    if (part.length > MAX_PARAGRAPH_CHARS) {
      fail(`entry paragraph ${i + 1} is ${part.length} chars, at most ${MAX_PARAGRAPH_CHARS}`);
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
  // No line may carry trailing whitespace, and no double space may
  // hide anywhere: both are typos the eye skips and the gate would not catch.
  for (const line of letter.split("\n")) {
    if (line !== line.trimEnd()) {
      fail("entry line has trailing whitespace");
    }
  }
  if (letter.includes("  ")) {
    fail("entry must not contain a double space");
  }
  // The letter must hold its anchors: the greeting, the named
  // feeling, the one lesson, and the encouragement to keep going.
  // Each anchor is checked against its own paragraph, in order.
  if (!letter.startsWith("Hey,")) {
    fail("entry must open as a letter to a friend");
  }
  for (const anchor of ANCHORS) {
    if (!parts[anchor.paragraph - 1].includes(anchor.phrase)) {
      fail(`entry paragraph ${anchor.paragraph} must hold its anchor`);
    }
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
