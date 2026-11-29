(() => {
  const audio = document.querySelector("#audio");
  const list = document.querySelector("#track-list");
  const title = document.querySelector("#selected-track");
  const status = document.querySelector("#playback-status");
  const waveform = document.querySelector("#wave-bars");
  const seek = document.querySelector("#seek");
  const elapsed = document.querySelector("#elapsed");
  const duration = document.querySelector("#duration");
  const toggle = document.querySelector("#toggle");
  const toggleIcon = toggle.querySelector(".play-icon");
  const lyrics = document.querySelector("#lyrics-text");
  const lyricsNote = document.querySelector("#lyrics-note");
  const lyricSection = lyrics.closest("details");
  const rows = [];

  let selected = 0;
  let bars = [];
  let paintedBars = 0;
  let playbackError = false;

  function formatTime(seconds) {
    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    return minutes + ":" + String(total % 60).padStart(2, "0");
  }

  function paintState() {
    const playing = !audio.paused && !audio.ended && !playbackError;
    status.textContent = playbackError
      ? "Аудио не загрузилось. Попробуй ещё раз."
      : playing ? "Сейчас играет" : "Выбранный трек";
    toggle.setAttribute("aria-label", playing ? "Пауза" : "Воспроизвести");
    toggleIcon.classList.toggle("is-paused", playing);

    rows.forEach(({ button, icon }, index) => {
      const current = index === selected;
      const active = current && playing;
      if (current) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
      button.setAttribute("aria-label", (active ? "Пауза" : "Воспроизвести") + " «" + tracks[index].title + "»");
      icon.classList.toggle("is-paused", active);
    });
  }

  function paintProgress() {
    const loaded = Number.isFinite(audio.duration) && audio.duration > 0 && !playbackError;
    const length = loaded ? audio.duration : tracks[selected].seconds;
    const current = audio.currentTime;
    const progress = Math.min(1, current / length);
    const filled = Math.round(progress * bars.length);
    seek.disabled = !loaded;
    seek.value = String(Math.round(progress * Number(seek.max)));
    seek.setAttribute("aria-valuetext", formatTime(current) + " из " + formatTime(length));
    elapsed.textContent = formatTime(current);
    duration.textContent = formatTime(Math.round(length));

    for (let index = Math.min(paintedBars, filled); index < Math.max(paintedBars, filled); index += 1) {
      bars[index].classList.toggle("played", index < filled);
    }
    paintedBars = filled;
  }

  function selectTrack(index) {
    selected = index;
    playbackError = false;
    const track = tracks[index];
    audio.src = track.audio;
    title.textContent = track.title;
    lyrics.textContent = track.lyrics;
    lyricsNote.hidden = !track.transcribed;
    lyricSection.hidden = !track.lyrics;
    waveform.replaceChildren();
    bars = track.waveform.map(peak => {
      const bar = document.createElement("i");
      bar.style.height = peak + "%";
      return bar;
    });
    waveform.append(...bars);
    paintedBars = 0;
    paintProgress();
    paintState();
  }

  async function startPlayback() {
    if (playbackError) selectTrack(selected);
    const activeTrack = selected;
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError" && selected === activeTrack) {
        playbackError = true;
        paintState();
        paintProgress();
      }
    }
  }

  function togglePlayback() {
    if (audio.paused || playbackError) void startPlayback();
    else audio.pause();
  }

  function stepTrack(direction) {
    const keepPlaying = !audio.paused && !audio.ended && !playbackError;
    selectTrack((selected + direction + tracks.length) % tracks.length);
    if (keepPlaying) void startPlayback();
  }

  tracks.forEach((track, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.className = "track-button";
    button.type = "button";

    const circle = document.createElement("span");
    circle.className = "track-icon";
    circle.setAttribute("aria-hidden", "true");
    const icon = document.createElement("span");
    icon.className = "play-icon";
    circle.append(icon);

    const label = document.createElement("span");
    label.className = "track-title";
    label.textContent = track.title;
    const length = document.createElement("span");
    length.className = "track-duration";
    length.textContent = formatTime(track.seconds);

    button.append(circle, label, length);
    button.addEventListener("click", () => {
      if (index === selected) {
        togglePlayback();
      } else {
        selectTrack(index);
        void startPlayback();
      }
    });
    item.append(button);
    list.append(item);
    rows.push({ button, icon });
  });

  toggle.addEventListener("click", togglePlayback);
  document.querySelector("#previous").addEventListener("click", () => stepTrack(-1));
  document.querySelector("#next").addEventListener("click", () => stepTrack(1));
  seek.addEventListener("input", () => {
    audio.currentTime = Number(seek.value) / Number(seek.max) * audio.duration;
    paintProgress();
  });

  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, paintState);
  for (const event of ["loadedmetadata", "durationchange", "timeupdate", "seeked"]) {
    audio.addEventListener(event, paintProgress);
  }
  audio.addEventListener("error", () => {
    playbackError = true;
    paintState();
    paintProgress();
  });

  selectTrack(0);
  document.querySelector("#track-count").textContent = tracks.length + " треков";
  document.querySelector("#music-grid").hidden = false;
})();
