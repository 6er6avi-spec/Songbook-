const test = require("node:test");
const assert = require("node:assert/strict");
const { changeChord } = require("../chords.js");

test("German H notation is treated as B natural", () => {
  assert.equal(changeChord("H", 0), "B");
  assert.equal(changeChord("Hm", 0), "Bm");
  assert.equal(changeChord("H7", 0), "B7");
});

test("H chords transpose in both directions", () => {
  assert.equal(changeChord("Hm", 2), "C#m");
  assert.equal(changeChord("H", -2), "A");
});

test("slash chords transpose both root and bass note", () => {
  assert.equal(changeChord("G/H", 2), "A/C#");
  assert.equal(changeChord("G/H", -2), "F/A");
  assert.equal(changeChord("D/F#", 2), "E/G#");
});

test("flat notes are normalized and transposed", () => {
  assert.equal(changeChord("Bb", 2), "C");
  assert.equal(changeChord("Eb/G", 2), "F/A");
});

test("unsupported chord strings are returned unchanged", () => {
  assert.equal(changeChord("N.C.", 3), "N.C.");
  assert.equal(changeChord("G/H/C", 1), "G/H/C");
});

test("lyric chord matcher recognizes H and slash-bass notation", () => {
  const pattern =
    /\\[([A-GH](?:#|b)?(?:maj7|m7|m|7|sus2|sus4|add9|dim|aug)?(?:\\/[A-GH](?:#|b)?)?)\\]/g;
  const matches = [..."[Hm] [G/H] [H] [G/H]".matchAll(pattern)];
  assert.deepEqual(matches.map(match => match[1]), ["Hm", "G/H", "H", "G/H"]);
});
