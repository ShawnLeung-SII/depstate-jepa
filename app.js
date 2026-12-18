// 1. Coming-soon resource buttons
const releaseStatus = document.querySelector('#release-status');
document.querySelectorAll('[data-coming-soon]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const resource = button.dataset.comingSoon;
    const labelSpan = button.querySelector('span');
    if (labelSpan) labelSpan.textContent = `${resource} · Coming Soon`;
    else button.textContent = `${resource} · Coming Soon`;
    button.setAttribute('aria-label', `${resource} coming soon`);
    button.setAttribute('aria-disabled', 'true');
    if (releaseStatus) releaseStatus.textContent = `${resource} will be released shortly.`;
  });
});

// 2. Synced RGB & Depth Hero Video
const heroRgb = document.getElementById('hero-rgb');
const heroDepth = document.getElementById('hero-depth');
const filmToggle = document.getElementById('film-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let manuallyPaused = reducedMotion;

const clockText = (s) =>
  Number.isFinite(s)
    ? `${Math.floor(s / 60).toString().padStart(2, '0')}:${Math.floor(s % 60).toString().padStart(2, '0')}`
    : '--:--';

function syncFilmButton() {
  if (!heroRgb || !filmToggle) return;
  const paused = heroRgb.paused;
  filmToggle.innerHTML = paused ? '&#9654;' : '&#10074;&#10074;';
  filmToggle.setAttribute('aria-label', paused ? 'Play overview video' : 'Pause overview video');
}

function pauseFilm() {
  if (heroRgb) heroRgb.pause();
  if (heroDepth) heroDepth.pause();
  syncFilmButton();
}

function playFilm() {
  if (!heroRgb || !heroDepth) return;
  heroDepth.currentTime = heroRgb.currentTime;
  heroRgb.play().catch(syncFilmButton);
  heroDepth.play().catch(() => {});
  syncFilmButton();
}

if (heroRgb && heroDepth && filmToggle) {
  heroRgb.addEventListener('loadedmetadata', () => {
    const lenEl = document.getElementById('film-length');
    if (lenEl) lenEl.textContent = clockText(heroRgb.duration);
  });
  heroRgb.addEventListener('timeupdate', () => {
    const clk = document.getElementById('film-clock');
    if (clk) clk.textContent = clockText(heroRgb.currentTime);
    if (Math.abs(heroDepth.currentTime - heroRgb.currentTime) > 0.3) {
      heroDepth.currentTime = heroRgb.currentTime;
    }
  });
  heroRgb.addEventListener('play', syncFilmButton);
  heroRgb.addEventListener('pause', syncFilmButton);
  filmToggle.addEventListener('click', () => {
    manuallyPaused = !heroRgb.paused;
    if (manuallyPaused) pauseFilm();
    else playFilm();
  });
  if (reducedMotion) {
    heroRgb.autoplay = false;
    heroDepth.autoplay = false;
    pauseFilm();
  }
  const heroFilmEl = document.querySelector('.hero-film');
  if ('IntersectionObserver' in window && heroFilmEl) {
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) pauseFilm();
          else if (!manuallyPaused) playFilm();
        });
      },
      { threshold: 0.12 }
    ).observe(heroFilmEl);
  }
}

// Helper for button active toggle
function setPressedGroup(selector, current) {
  document.querySelectorAll(selector).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn === current));
  });
}

// 3. Spatial Perception Visualization Switcher
const spatialData = {
  depth: {
    file: 'spatial-depth',
    title: 'Monocular depth estimation on NYUv2.',
    caption: 'Task-specific probes read frozen encoder features. RGB inputs and ground-truth depth are shown as references, with a common metric color scale for predicted depth.',
  },
  segmentation: {
    file: 'spatial-segmentation',
    title: 'Semantic segmentation on VOC12.',
    caption: 'Task-specific probes read frozen encoder features. RGB inputs and ground-truth annotations provide references, with a consistent class palette for segmentation maps.',
  },
};

document.querySelectorAll('[data-spatial]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const item = spatialData[btn.dataset.spatial];
    if (!item) return;
    setPressedGroup('[data-spatial]', btn);
    const img = document.getElementById('spatial-image');
    const zoom = document.getElementById('spatial-zoom');
    const titleEl = document.getElementById('spatial-caption-title');
    const capEl = document.getElementById('spatial-caption');
    if (img) {
      img.src = `assets/${item.file}.webp`;
      img.alt = item.title;
    }
    if (zoom) {
      zoom.href = `assets/${item.file}.webp`;
      zoom.dataset.caption = `${item.title} ${item.caption}`;
    }
    if (titleEl) titleEl.textContent = item.title;
    if (capEl) capEl.textContent = item.caption;
  });
});

// 4. Real-Robot Demonstration Video Switcher
const demoVideo = document.getElementById('demo-video');
const demoState = { task: 'cup', view: '1', mode: 'rgb' };
const taskNames = { cup: 'Cup pick & place', drawer: 'Drawer opening', close: 'Drawer closing' };

function updateDemoVideo() {
  if (!demoVideo) return;
  const wasPlaying = !demoVideo.paused;
  const t = demoVideo.currentTime;
  demoVideo.pause();
  demoVideo.poster = `assets/${demoState.task}-${demoState.view}.jpg`;
  demoVideo.src = `assets/${demoState.task}-${demoState.view}-${demoState.mode}.mp4`;
  demoVideo.load();
  const titleEl = document.getElementById('demo-title');
  const capEl = document.getElementById('demo-caption');
  const label = `${taskNames[demoState.task]} · View ${demoState.view} · ${demoState.mode.toUpperCase()} observation`;
  if (titleEl) titleEl.textContent = taskNames[demoState.task];
  if (capEl) capEl.textContent = label;
  demoVideo.setAttribute('aria-label', label);
  demoVideo.addEventListener(
    'loadedmetadata',
    () => {
      demoVideo.currentTime = Math.min(t, Math.max(0, demoVideo.duration - 0.1));
      if (wasPlaying) demoVideo.play().catch(() => {});
    },
    { once: true }
  );
}

['task', 'view', 'mode'].forEach((key) => {
  document.querySelectorAll(`[data-${key}]`).forEach((btn) => {
    btn.addEventListener('click', () => {
      if (demoState[key] === btn.dataset[key]) return;
      const changingTask = key === 'task';
      demoState[key] = btn.dataset[key];
      setPressedGroup(`[data-${key}]`, btn);
      if (changingTask && demoVideo) demoVideo.currentTime = 0;
      updateDemoVideo();
    });
  });
});

// 5. Multi-View RGB-D Rollout Sequence Switcher
document.querySelectorAll('[data-rollout]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setPressedGroup('[data-rollout]', btn);
    const key = btn.dataset.rollout;
    const isCup = key.startsWith('cup');
    const view = key.endsWith('1') ? '1' : '2';
    const title = `${isCup ? 'Cup picking and placing' : 'Drawer opening and closing'} · View ${view}.`;
    const img = document.getElementById('rollout-image');
    const zoom = document.getElementById('rollout-zoom');
    const caption = document.getElementById('rollout-caption');
    if (img) {
      img.src = `assets/${key}.webp`;
      img.alt = title;
    }
    if (zoom) {
      zoom.href = `assets/${key}.webp`;
      zoom.dataset.caption = `${title} Recorded RGB-D observations during real-robot manipulation.`;
    }
    if (caption) {
      caption.innerHTML = `<strong>${title}</strong> Recorded RGB-D observations during real-robot manipulation.`;
    }
  });
});

// 6. Unified Lightbox Modal
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxClose = document.getElementById('lightbox-close');
let lastFocused = null;

function openLightbox(src, alt, caption) {
  if (!lightbox || !lightboxImg) return;
  lastFocused = document.activeElement;
  lightboxImg.src = src;
  lightboxImg.alt = alt || '';
  if (lightboxCaption) lightboxCaption.textContent = caption || '';
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
  if (lightboxClose) lightboxClose.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  lightboxImg.src = '';
  document.body.style.overflow = '';
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    const img = trigger.querySelector('img');
    const figcap = trigger.closest('figure')?.querySelector('figcaption')?.textContent || '';
    openLightbox(
      trigger.getAttribute('href'),
      img?.getAttribute('alt') || '',
      trigger.dataset.caption || figcap
    );
  });
});

document.querySelectorAll('[data-lightbox-close]').forEach((el) => el.addEventListener('click', closeLightbox));
if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeLightbox();
});

// 7. Copy BibTeX Button
const copyBtn = document.getElementById('copy-citation');
const citeCode = document.getElementById('citation');
const copyStatus = document.getElementById('copy-status');
if (copyBtn && citeCode) {
  copyBtn.addEventListener('click', async () => {
    const text = citeCode.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    copyBtn.textContent = 'Copied!';
    copyBtn.classList.add('copied');
    if (copyStatus) copyStatus.textContent = 'BibTeX citation copied.';
    setTimeout(() => {
      copyBtn.textContent = 'Copy BibTeX';
      copyBtn.classList.remove('copied');
    }, 1800);
  });
}

// 8. Active Nav Scroll Spy
const navLinks = [...document.querySelectorAll('header nav a[href^="#"]')];
const observedSections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
if ('IntersectionObserver' in window && observedSections.length) {
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${entry.target.id}`));
      });
    },
    { rootMargin: '-32% 0px -58% 0px' }
  );
  observedSections.forEach((sec) => obs.observe(sec));
}
