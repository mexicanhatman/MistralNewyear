export const THEMES = Object.freeze({
  midnight: Object.freeze({
    label: 'Midnight',
    colors: Object.freeze(['#c4b5fd', '#f0abfc', '#67e8f9', '#fef3c7']),
    card: Object.freeze(['#070813', '#21143d']),
    accent: '#c4b5fd'
  }),
  aurora: Object.freeze({
    label: 'Aurora',
    colors: Object.freeze(['#99f6e4', '#5eead4', '#a7f3d0', '#bfdbfe']),
    card: Object.freeze(['#031413', '#103c38']),
    accent: '#99f6e4'
  }),
  ember: Object.freeze({
    label: 'Ember',
    colors: Object.freeze(['#fdba74', '#fb923c', '#fda4af', '#fef08a']),
    card: Object.freeze(['#160906', '#4a1d1d']),
    accent: '#fdba74'
  }),
  sakura: Object.freeze({
    label: 'Sakura',
    colors: Object.freeze(['#f9a8d4', '#fbcfe8', '#fecdd3', '#e9d5ff']),
    card: Object.freeze(['#170912', '#4a1938']),
    accent: '#f9a8d4'
  })
});

export const DEFAULT_SETTINGS = Object.freeze({
  name: 'friend',
  message: 'May the year ahead bring you bright ideas, bold adventures, and people who make you smile.',
  theme: 'midnight',
  intensity: 55
});

function cleanText(value, maxLength) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function normalizeSettings(value = {}) {
  const input = value ?? {};
  const intensity = Number(input.intensity);

  return {
    name: cleanText(input.name, 24) || DEFAULT_SETTINGS.name,
    message: cleanText(input.message, 160) || DEFAULT_SETTINGS.message,
    theme: Object.hasOwn(THEMES, input.theme) ? input.theme : DEFAULT_SETTINGS.theme,
    intensity: Number.isFinite(intensity)
      ? Math.min(100, Math.max(10, Math.round(intensity)))
      : DEFAULT_SETTINGS.intensity
  };
}

export function settingsFromSearch(search = '') {
  const params = new URLSearchParams(search);
  const defaults = normalizeSettings();

  return normalizeSettings({
    name: params.has('to') ? params.get('to') : defaults.name,
    message: params.has('message') ? params.get('message') : defaults.message,
    theme: params.has('theme') ? params.get('theme') : defaults.theme,
    intensity: params.has('energy') ? params.get('energy') : defaults.intensity
  });
}

export function settingsToSearch(value) {
  const settings = normalizeSettings(value);
  const params = new URLSearchParams();

  if (settings.name !== DEFAULT_SETTINGS.name) params.set('to', settings.name);
  if (settings.message !== DEFAULT_SETTINGS.message) params.set('message', settings.message);
  if (settings.theme !== DEFAULT_SETTINGS.theme) params.set('theme', settings.theme);
  if (settings.intensity !== DEFAULT_SETTINGS.intensity) params.set('energy', String(settings.intensity));

  return params.toString();
}
