import { GenerativeAudio } from './audio.js';
import { downloadCard } from './card.js';
import { DEFAULT_SETTINGS, THEMES, normalizeSettings, settingsFromSearch, settingsToSearch } from './config.js';
import { FireworksShow } from './fireworks.js';

const STORAGE_KEY = 'mistral-newyear-settings';
const byId = (id) => document.getElementById(id);
const canvas = byId('fireworks');
const controls = byId('controls');
const nameInput = byId('name');
const messageInput = byId('message');
const themeInput = byId('theme');
const intensityInput = byId('intensity');
const intensityOutput = byId('intensity-value');
const recipient = byId('recipient');
const greetingMessage = byId('greeting-message');
const musicButton = byId('music-toggle');
const musicState = byId('music-state');
const status = byId('status');
const saveButton = byId('save-card');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function loadSettings() {
  if (window.location.search) return settingsFromSearch(window.location.search);
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {});
  } catch {
    return normalizeSettings();
  }
}

let settings = loadSettings();
const show = new FireworksShow(canvas, {
  theme: THEMES[settings.theme],
  intensity: settings.intensity,
  reducedMotion
});
const audio = new GenerativeAudio();

function setStatus(message) {
  status.textContent = message;
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    return;
  }
}

function syncControls() {
  nameInput.value = settings.name;
  messageInput.value = settings.message;
  themeInput.value = settings.theme;
  intensityInput.value = String(settings.intensity);
}

function applySettings() {
  document.body.dataset.theme = settings.theme;
  recipient.textContent = settings.name;
  greetingMessage.textContent = settings.message;
  intensityOutput.value = `${settings.intensity}%`;
  intensityOutput.textContent = `${settings.intensity}%`;
  const rangeProgress = ((settings.intensity - 10) / 90) * 100;
  intensityInput.style.setProperty('--range-progress', `${rangeProgress}%`);
  document.querySelector('meta[name="theme-color"]').setAttribute('content', THEMES[settings.theme].card[0]);
  show.setTheme(THEMES[settings.theme]);
  show.setIntensity(settings.intensity);
  persist();
}

function updateFromControls() {
  settings = normalizeSettings({
    name: nameInput.value,
    message: messageInput.value,
    theme: themeInput.value,
    intensity: intensityInput.value
  });
  applySettings();
}

function updateMusic(playing) {
  musicButton.setAttribute('aria-checked', String(playing));
  musicState.textContent = playing ? 'On' : 'Off';
}

async function toggleMusic() {
  if (audio.playing) {
    audio.stop();
    updateMusic(false);
    setStatus('Soundtrack off. The fireworks carry on.');
    return;
  }

  try {
    await audio.start();
    updateMusic(true);
    setStatus('Generative soundtrack on.');
  } catch (error) {
    audio.stop();
    updateMusic(false);
    setStatus(error instanceof Error ? error.message : 'Audio could not start.');
  }
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  textarea.remove();
  if (!copied) throw new Error('Copy failed. You can copy the URL from your address bar.');
}

controls.addEventListener('submit', (event) => event.preventDefault());
controls.addEventListener('input', updateFromControls);
byId('finale-button').addEventListener('click', () => {
  show.finale();
  setStatus('Finale launched. Enjoy the sparkle.');
});
musicButton.addEventListener('click', toggleMusic);
saveButton.addEventListener('click', async () => {
  saveButton.disabled = true;
  setStatus('Preparing your card…');
  try {
    await downloadCard(settings);
    setStatus('Card saved as a PNG. Send a little joy.');
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'The card could not be created.');
  } finally {
    saveButton.disabled = false;
  }
});
byId('copy-button').addEventListener('click', async () => {
  const query = settingsToSearch(settings);
  const url = `${window.location.origin}${window.location.pathname}${query ? `?${query}` : ''}`;
  try {
    await copyText(url);
    setStatus('Share link copied.');
  } catch (error) {
    setStatus(error instanceof Error ? error.message : 'Copy failed.');
  }
});
byId('reset-button').addEventListener('click', () => {
  settings = normalizeSettings(DEFAULT_SETTINGS);
  syncControls();
  applySettings();
  window.history.replaceState(null, '', window.location.pathname);
  setStatus('Back to the original sparkle.');
});

document.addEventListener('pointerdown', (event) => {
  if (event.target instanceof Element && event.target.closest('button, input, textarea, select, a, .studio')) return;
  show.launch(event.clientX, event.clientY);
});

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  const key = event.key.toLowerCase();
  if (key === 'f') {
    show.finale();
    setStatus('Finale launched. Enjoy the sparkle.');
  }
  if (key === 'm') toggleMusic();
});

window.addEventListener('pagehide', () => audio.stop());
byId('year').textContent = String(new Date().getFullYear());
syncControls();
applySettings();
show.start();
if (!reducedMotion) setTimeout(() => show.launch(), 350);
