let songs = [];
let selectedSong = null;
let transpose = 0;

const list = document.getElementById("song-list");
const view = document.getElementById("song-view");
const search = document.getElementById("search");
const category = document.getElementById("category");

async function loadSongs() {
  try {
    const response = await fetch("data/songs.json");
    if (!response.ok) throw new Error("Catalog loading failed");
    songs = await response.json();
    renderList();
  } catch (error) {
    list.textContent = "Ошибка загрузки каталога песен.";
  }
}

function renderList() {
  const query = search.value.toLowerCase().trim();
  const filter = category.value;

  const filtered = songs.filter(song => {
    const matchesText =
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query);

    return matchesText &&
      (filter === "all" || song.category === filter);
  });

  list.innerHTML = "";

  if (!filtered.length) {
    list.textContent = "Песни не найдены";
    return;
  }

  filtered.forEach(song => {
    const button = document.createElement("button");
    button.className = "song-item" +
      (selectedSong?.id === song.id ? " active" : "");

    const title = document.createElement("span");
    title.textContent = song.title;

    const artist = document.createElement("small");
    artist.textContent = song.artist;

    button.append(title, artist);
    button.addEventListener("click", () => {
      selectedSong = song;
      transpose = 0;
      renderList();
      renderSong();
    });

    list.appendChild(button);
  });
}

const notes = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"
];

const flatToSharp = {
  Db: "C#", Eb: "D#", Gb: "F#",
  Ab: "G#", Bb: "A#"
};

function changeChord(chord, amount) {
  const match = chord.match(/^([A-G](?:#|b)?)(.*)$/);
  if (!match) return chord;

  let root = flatToSharp[match[1]] || match[1];
  const suffix = match[2];
  const index = notes.indexOf(root);

  if (index < 0) return chord;

  const newRoot = notes[(index + amount % 12 + 12) % 12];
  return newRoot + suffix;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function formatLyrics(lyrics) {
  const chordPattern =
    /\[([A-G](?:#|b)?(?:maj7|m7|m|7|sus2|sus4|add9|dim|aug)?)\]/g;

  return lyrics.split("\n").map(line => {
    if (!line.trim()) {
      return '<div class="lyric-line lyric-empty">&nbsp;</div>';
    }

    const matches = [...line.matchAll(chordPattern)];
    let html = "";
    let lastIndex = 0;

    matches.forEach((match, i) => {
      const before = line.slice(lastIndex, match.index);

      if (before) {
        html += `
          <span class="chord-unit">
            <span class="chord-placeholder"></span>
            <span class="lyric-words">${escapeHTML(before)}</span>
          </span>`;
      }

      const textStart = match.index + match[0].length;
      const nextStart = matches[i + 1]
        ? matches[i + 1].index
        : line.length;

      const words = line.slice(textStart, nextStart);
      const chord = changeChord(match[1], transpose);

      html += `
        <span class="chord-unit">
          <span class="chord">${escapeHTML(chord)}</span>
          <span class="lyric-words">${escapeHTML(words)}</span>
        </span>`;

      lastIndex = nextStart;
    });

    if (lastIndex < line.length) {
      html += `
        <span class="chord-unit">
          <span class="chord-placeholder"></span>
          <span class="lyric-words">${escapeHTML(line.slice(lastIndex))}</span>
        </span>`;
    }

    return `<div class="lyric-line">${html}</div>`;
  }).join("");
}
function renderSong() {
  if (!selectedSong) return;

  const title = escapeHTML(selectedSong.title);
  const artist = escapeHTML(selectedSong.artist);
  const key = escapeHTML(
    changeChord(selectedSong.key, transpose)
  );

  view.innerHTML = `
    <h2 class="song-title">${title}</h2>
    <p class="song-meta">${artist} · Тональность: ${key}</p>

    <div class="song-actions">
      <button id="down">− Тон</button>
      <button id="up">+ Тон</button>
      <button id="reset">Сбросить</button>
    </div>

    <div class="song-text">
      ${formatLyrics(selectedSong.lyrics)}
    </div>
  `;

  document.getElementById("down").onclick = () => {
    transpose--;
    renderSong();
  };

  document.getElementById("up").onclick = () => {
    transpose++;
    renderSong();
  };

  document.getElementById("reset").onclick = () => {
    transpose = 0;
    renderSong();
  };
}

search.addEventListener("input", renderList);
category.addEventListener("change", renderList);

loadSongs();
