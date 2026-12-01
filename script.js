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
    if (!response.ok) throw new Error("Не удалось загрузить песни");
    songs = await response.json();
    renderList();
  } catch (error) {
    list.textContent = "Ошибка загрузки каталога. Запусти сайт через локальный сервер.";
  }
}

function renderList() {
  const query = search.value.toLowerCase().trim();
  const filter = category.value;

  const filtered = songs.filter(song => {
    const matchesText =
      song.title.toLowerCase().includes(query) ||
      song.artist.toLowerCase().includes(query);

    const matchesCategory =
      filter === "all" || song.category === filter;

    return matchesText && matchesCategory;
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

const notes = ["C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B"];

function changeChord(chord, amount) {
  return chord.replace(/[A-G]#?b?/, note => {
    const index = notes.indexOf(note);
    if (index < 0) return note;
    return notes[(index + amount + 12) % 12];
  });
}

function renderSong() {
  if (!selectedSong) return;

  const lyrics = selectedSong.lyrics.replace(
    /\[([A-G][#b]?m?(?:7|maj7|sus4|sus2|add9)?)\]/g,
    (_, chord) =>
      `<span class="chord">${changeChord(chord, transpose)}</span>`
  );

  view.innerHTML = `
    <h2 class="song-title">${selectedSong.title}</h2>
    <p class="song-meta">${selectedSong.artist} · Тональность: ${changeChord(selectedSong.key, transpose)}</p>
    <div class="song-actions">
      <button id="down">− Тон</button>
      <button id="up">+ Тон</button>
      <button id="reset">Сбросить</button>
    </div>
    <div class="song-text">${lyrics}</div>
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
