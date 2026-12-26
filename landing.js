"use strict";

const snowfallContainer = document.querySelector(".snowfall");
const paperCard = document.querySelector(".paper-card");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const backgroundMusic = document.querySelector("#background-music");
const musicToggle = document.querySelector("#landing-music-toggle");
const cardLinks = document.querySelectorAll('a[href="card.html"]');
const musicTimeKey = "christmasCardMusicTime";
const musicMutedKey = "christmasCardMusicMuted";

backgroundMusic.volume = 0.4;
backgroundMusic.muted = sessionStorage.getItem(musicMutedKey) === "true";

function updateMusicToggle() {
  musicToggle.textContent = backgroundMusic.muted
    ? "Unmute music"
    : backgroundMusic.paused
      ? "Play music"
      : "Mute music";
}

function startBackgroundMusic() {
  backgroundMusic.play().then(updateMusicToggle).catch(updateMusicToggle);
}

backgroundMusic.addEventListener("play", updateMusicToggle);
backgroundMusic.addEventListener("pause", updateMusicToggle);
backgroundMusic.addEventListener("volumechange", updateMusicToggle);
backgroundMusic.addEventListener("error", () => {
  musicToggle.disabled = true;
  musicToggle.textContent = "Music unavailable";
});
musicToggle.addEventListener("click", () => {
  if (backgroundMusic.paused) {
    backgroundMusic.muted = false;
    sessionStorage.setItem(musicMutedKey, "false");
    startBackgroundMusic();
    return;
  }
  backgroundMusic.muted = !backgroundMusic.muted;
  sessionStorage.setItem(musicMutedKey, String(backgroundMusic.muted));
  updateMusicToggle();
});
cardLinks.forEach((link) => {
  link.addEventListener("click", () => {
    sessionStorage.setItem(musicTimeKey, String(backgroundMusic.currentTime));
    if (backgroundMusic.paused && !backgroundMusic.muted) startBackgroundMusic();
  });
});
updateMusicToggle();
startBackgroundMusic();

if (reducedMotion.matches) paperCard.classList.add("is-visible");

reducedMotion.addEventListener("change", (event) => {
  if (event.matches) paperCard.classList.add("is-visible");
});

for (let index = 0; index < 62; index += 1) {
  const flake = document.createElement("span");
  flake.className = "snowflake";
  flake.style.setProperty("--left", `${Math.random() * 100}%`);
  flake.style.setProperty("--size", `${1 + Math.random() * 3}px`);
  flake.style.setProperty("--opacity", `${0.28 + Math.random() * 0.64}`);
  flake.style.setProperty("--duration", `${8 + Math.random() * 13}s`);
  flake.style.setProperty("--delay", `${-Math.random() * 19}s`);
  flake.style.setProperty("--drift", `${-45 + Math.random() * 90}px`);
  snowfallContainer.append(flake);
}

if ("IntersectionObserver" in window) {
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          paperCard.classList.add("is-visible");
          cardObserver.unobserve(paperCard);
        }
      });
    },
    { threshold: 0.24 },
  );
  cardObserver.observe(paperCard);
} else {
  paperCard.classList.add("is-visible");
}

let scrollQueued = false;

function updateParallax() {
  document.querySelectorAll("[data-depth]").forEach((layer) => {
    const offset = window.scrollY * Number(layer.dataset.depth);
    layer.style.transform = `translate3d(0, ${offset}px, 0)`;
  });
  scrollQueued = false;
}

window.addEventListener(
  "scroll",
  () => {
    if (reducedMotion.matches || scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(updateParallax);
  },
  { passive: true },
);
