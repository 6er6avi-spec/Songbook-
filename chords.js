(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.SongBookChords = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const notes = [
    "C", "C#", "D", "D#", "E", "F",
    "F#", "G", "G#", "A", "A#", "B"
  ];

  const flatToSharp = {
    Db: "C#", Eb: "D#", Gb: "F#",
    Ab: "G#", Bb: "A#"
  };

  function normalizeNote(note) {
    // В немецкой системе H — это B natural.
    return flatToSharp[note] || (note === "H" ? "B" : note);
  }

  function transposeNote(note, amount) {
    const normalized = normalizeNote(note);
    const index = notes.indexOf(normalized);
    if (index < 0) return note;

    return notes[(index + amount % 12 + 12) % 12];
  }

  function changeChord(chord, amount) {
    if (amount % 12 === 0) return chord;

    const match = String(chord).match(
      /^([A-GH](?:#|b)?)(maj7|m7|sus2|sus4|add9|dim|aug|m|7)?(?:\/([A-GH](?:#|b)?))?$/
    );
    if (!match) return chord;

    const root = transposeNote(match[1], amount);
    const quality = match[2] || "";
    const bass = match[3]
      ? "/" + transposeNote(match[3], amount)
      : "";

    return root + quality + bass;
  }

  return { changeChord };
});
