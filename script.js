let songs = [];
let selectedSong = null;
let transpose = 0;

let favorites = new Set(
  JSON.parse(localStorage.getItem("songbook-favorites") || "[]")
);

let showFavorites = false;

const list = document.getElementById("song-list");
const view = document.getElementById("song-view");
const search = document.getElementById("search");
const category = document.getElementById("category");

// Режим поиска
const searchMode = document.createElement("select");
searchMode.id = "search-mode";
searchMode.className = "search-mode";
searchMode.innerHTML = `
  <option value="artist">По автору</option>
  <option value="title">По названию</option>
  <option value="key">По тональности</option>
`;
search.parentElement.insertBefore(searchMode, search);

// Кнопка фильтра избранного
const favoritesFilter = document.createElement("button");
favoritesFilter.id = "favorites-filter";
favoritesFilter.type = "button";
favoritesFilter.textContent = "☆ Избранное";
favoritesFilter.className = "favorites-filter";
category.insertAdjacentElement("afterend", favoritesFilter);

favoritesFilter.addEventListener("click", () => {
  showFavorites = !showFavorites;
  favoritesFilter.classList.toggle("active", showFavorites);
  favoritesFilter.textContent = showFavorites
    ? "★ Избранное"
    : "☆ Избранное";
  renderList();
});

function saveFavorites() {
  localStorage.setItem(
    "songbook-favorites",
    JSON.stringify([...favorites])
  );
}

function toggleFavorite(id) {
  if (favorites.has(id)) {
    favorites.delete(id);
  } else {
    favorites.add(id);
  }

  saveFavorites();
  renderList();

  if (selectedSong) renderSong();
}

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
  const query = search.value.trim().toLowerCase();
  const mode = searchMode.value;
  const filter = category.value;

  const filtered = songs.filter(song => {
    let matchesText = true;

    if (query) {
      if (mode === "artist") {
        matchesText = song.artist.toLowerCase().includes(query);
      } else if (mode === "title") {
        matchesText = song.title.toLowerCase().includes(query);
      } else if (mode === "key") {
        matchesText = song.key.toLowerCase() === query;
      }
    }

    const matchesCategory =
      filter === "all" || song.category === filter;
    const matchesFavorites =
      !showFavorites || favorites.has(song.id);

    return matchesText && matchesCategory && matchesFavorites;
  });

  list.innerHTML = "";

  if (!filtered.length) {
    list.textContent = showFavorites
      ? "В избранном пока нет подходящих песен"
      : "Песни не найдены";
    return;
  }

  filtered.forEach(song => {
    const row = document.createElement("div");
    row.className = "song-list-row";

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

    const star = document.createElement("button");
    star.type = "button";
    star.className = "favorite-star";
    star.textContent = favorites.has(song.id) ? "★" : "☆";
    star.setAttribute(
      "aria-label",
      favorites.has(song.id)
        ? "Убрать из избранного"
        : "Добавить в избранное"
    );

    star.addEventListener("click", () => {
      toggleFavorite(song.id);
    });

    row.append(button, star);
    list.appendChild(row);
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

  const isFavorite = favorites.has(selectedSong.id);

  view.innerHTML = `
    <h2 class="song-title">${title}</h2>
    <p class="song-meta">${artist} · Тональность: ${key}</p>
${selectedSong.sourceUrl ? `
  <p class="song-source">
    <a href="${escapeHTML(selectedSong.sourceUrl)}"
       target="_blank"
       rel="noopener noreferrer">
      Открыть на HolyChords ↗
    </a>
  </p>
` : ""}0
    <div class="song-actions">
      <button id="down">− Тон</button>
      <button id="up">+ Тон</button>
      <button id="reset">Сбросить</button>
      <button id="favorite-toggle" class="song-favorite">
        ${isFavorite ? "★ В избранном" : "☆ В избранное"}
      </button>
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

  document.getElementById("favorite-toggle").onclick = () => {
    toggleFavorite(selectedSong.id);
  };
}

search.addEventListener("input", renderList);
searchMode.addEventListener("change", renderList);
category.addEventListener("change", renderList);

loadSongs();
