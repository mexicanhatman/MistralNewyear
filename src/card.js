import { THEMES } from './config.js';

function drawFirework(ctx, x, y, radius, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';

  colors.forEach((color, ring) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.58 - ring * 0.1;
    ctx.lineWidth = 2;
    for (let index = 0; index < 18; index += 1) {
      const angle = (index / 18) * Math.PI * 2 + ring * 0.12;
      const inner = radius * (0.22 + ring * 0.1);
      const outer = radius * (0.72 + ((index + ring) % 4) * 0.08);
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
  });

  ctx.restore();
}

function wrapText(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }

  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;

  const visible = lines.slice(0, maxLines);
  let last = visible[maxLines - 1];
  while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
    last = last.slice(0, -1);
  }
  visible[maxLines - 1] = `${last}…`;
  return visible;
}

export function renderCard(settings, year = new Date().getFullYear()) {
  const theme = THEMES[settings.theme] ?? THEMES.midnight;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 1200, 630);
  background.addColorStop(0, theme.card[0]);
  background.addColorStop(1, theme.card[1]);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 1200, 630);

  const glow = ctx.createRadialGradient(980, 120, 10, 980, 120, 560);
  glow.addColorStop(0, `${theme.accent}38`);
  glow.addColorStop(1, `${theme.accent}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  ctx.fillStyle = '#ffffff';
  for (let index = 0; index < 74; index += 1) {
    const x = (index * 157.3) % 1200;
    const y = (index * index * 19.7) % 630;
    ctx.globalAlpha = 0.12 + (index % 5) * 0.07;
    ctx.fillRect(x, y, index % 7 === 0 ? 3 : 2, index % 7 === 0 ? 3 : 2);
  }
  ctx.globalAlpha = 1;

  drawFirework(ctx, 1010, 152, 128, theme.colors);
  drawFirework(ctx, 1120, 360, 72, theme.colors.slice().reverse());
  drawFirework(ctx, 850, 70, 54, theme.colors);

  ctx.strokeStyle = `${theme.accent}55`;
  ctx.lineWidth = 1;
  ctx.strokeRect(24.5, 24.5, 1151, 581);
  ctx.fillStyle = theme.accent;
  ctx.font = '600 19px Arial, sans-serif';
  ctx.fillText('HAPPY NEW YEAR', 72, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 62px Georgia, serif';
  ctx.fillText('New year. Brilliant you.', 72, 178);
  ctx.font = '25px Arial, sans-serif';
  ctx.fillStyle = '#e8e5f2';
  wrapText(ctx, settings.message, 770, 4).forEach((line, index) => {
    ctx.fillText(line, 72, 252 + index * 40);
  });
  ctx.fillStyle = theme.accent;
  ctx.font = 'italic 31px Georgia, serif';
  ctx.fillText(`For ${settings.name}`, 72, 526);
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.55;
  ctx.font = '18px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(year), 1128, 558);
  ctx.globalAlpha = 1;

  return canvas;
}

export async function downloadCard(settings) {
  const canvas = renderCard(settings);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('The card could not be created. Please try again.');

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const slug = settings.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'friend';
  anchor.href = url;
  anchor.download = `new-year-for-${slug}.png`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
