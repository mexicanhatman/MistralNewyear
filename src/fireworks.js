const TAU = Math.PI * 2;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function pick(palette, random) {
  const index = Math.min(palette.length - 1, Math.floor(random() * palette.length));
  return palette[index];
}

function hexToRgba(hex, alpha) {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex);
  if (!match) return `rgba(255, 255, 255, ${alpha})`;
  const [red, green, blue] = match.slice(1).map((part) => Number.parseInt(part, 16));
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function createShell({ targetX, targetY, height, palette, startX, random = Math.random }) {
  const originX = Number.isFinite(startX) ? startX : targetX + (random() - 0.5) * 120;
  const originY = height + 12;
  const flightTime = 1.05 + random() * 0.45;
  const gravity = 190;

  return {
    x: originX,
    y: originY,
    previousX: originX,
    previousY: originY,
    vx: (targetX - originX) / flightTime,
    vy: (targetY - originY - 0.5 * gravity * flightTime ** 2) / flightTime,
    gravity,
    targetY,
    flightTime,
    age: 0,
    color: pick(palette, random),
    palette,
    trail: []
  };
}

export function stepShell(shell, dt) {
  const vy = shell.vy + shell.gravity * dt;
  const trail = [...shell.trail, { x: shell.x, y: shell.y }].slice(-8);

  return {
    ...shell,
    previousX: shell.x,
    previousY: shell.y,
    x: shell.x + shell.vx * dt,
    y: shell.y + vy * dt,
    vy,
    age: shell.age + dt,
    trail
  };
}

export function shouldExplode(shell) {
  return shell.y <= shell.targetY || shell.vy >= -12 || shell.age > shell.flightTime + 0.25;
}

export function createExplosion(shell, { intensity = 55, random = Math.random, reducedMotion = false } = {}) {
  const count = reducedMotion ? 26 : Math.round(42 + intensity * 0.72);
  const baseSpeed = reducedMotion ? 85 : 90 + intensity * 0.8 + random() * 50;

  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * TAU + (random() - 0.5) * 0.16;
    const speed = baseSpeed * (0.35 + random() * 0.65);
    const life = reducedMotion ? 0.9 + random() * 0.6 : 1.3 + random() * 1.5;

    return {
      x: shell.x,
      y: shell.y,
      previousX: shell.x,
      previousY: shell.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 45 + random() * 45,
      drag: 0.5 + random() * 0.65,
      life,
      maxLife: life,
      color: random() > 0.18 ? shell.color : pick(shell.palette, random),
      size: reducedMotion ? 1.4 : 1 + random() * 1.8,
      twinkle: random() * TAU
    };
  });
}

export function stepParticle(particle, dt) {
  const drag = Math.exp(-particle.drag * dt);
  const vx = particle.vx * drag;
  const vy = particle.vy * drag + particle.gravity * dt;

  return {
    ...particle,
    previousX: particle.x,
    previousY: particle.y,
    x: particle.x + vx * dt,
    y: particle.y + vy * dt,
    vx,
    vy,
    life: particle.life - dt
  };
}

export class FireworksShow {
  constructor(canvas, { theme, intensity = 55, reducedMotion = false }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.theme = theme;
    this.intensity = intensity;
    this.reducedMotion = reducedMotion;
    this.shells = [];
    this.particles = [];
    this.width = 0;
    this.height = 0;
    this.lastTime = 0;
    this.nextAuto = 0;
    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  setTheme(theme) {
    this.theme = theme;
  }

  setIntensity(intensity) {
    this.intensity = intensity;
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  launch(x, y) {
    if (!this.width || !this.height || !this.theme) return;

    const targetX = Number.isFinite(x) ? clamp(x, 24, this.width - 24) : this.width * (0.12 + Math.random() * 0.76);
    const targetY = Number.isFinite(y)
      ? clamp(y, 70, this.height * 0.72)
      : this.height * (0.14 + Math.random() * 0.4);

    this.shells.push(createShell({
      targetX,
      targetY,
      height: this.height,
      palette: this.theme.colors,
      startX: targetX + (Math.random() - 0.5) * 100
    }));

    if (this.shells.length > 14) this.shells.shift();
  }

  finale() {
    const count = this.reducedMotion ? 3 : 9;
    const delay = this.reducedMotion ? 0 : 110;

    for (let index = 0; index < count; index += 1) {
      setTimeout(() => this.launch(), index * delay);
    }
  }

  start() {
    this.lastTime = performance.now();
    this.nextAuto = this.lastTime + 500;
    requestAnimationFrame(this.tick);
  }

  drawShell(shell) {
    const ctx = this.ctx;
    ctx.strokeStyle = hexToRgba(shell.color, 0.72);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    shell.trail.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.lineTo(shell.x, shell.y);
    ctx.stroke();
  }

  drawParticle(particle) {
    const ctx = this.ctx;
    const alpha = Math.max(0, particle.life / particle.maxLife);
    const flicker = this.reducedMotion ? 1 : 0.76 + Math.sin(particle.twinkle + particle.life * 20) * 0.24;
    ctx.strokeStyle = hexToRgba(particle.color, alpha * flicker);
    ctx.fillStyle = hexToRgba(particle.color, alpha * 0.82);
    ctx.lineWidth = particle.size;
    ctx.beginPath();
    ctx.moveTo(particle.previousX, particle.previousY);
    ctx.lineTo(particle.x, particle.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * 0.62, 0, TAU);
    ctx.fill();
  }

  tick(time) {
    const dt = Math.min(Math.max((time - this.lastTime) / 1000, 0), 0.034);
    this.lastTime = time;
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.ctx.globalCompositeOperation = 'lighter';

    this.shells = this.shells.flatMap((shell) => {
      const next = stepShell(shell, dt);
      if (shouldExplode(next)) {
        this.particles.push(...createExplosion(next, {
          intensity: this.intensity,
          reducedMotion: this.reducedMotion
        }));
        return [];
      }
      this.drawShell(next);
      return [next];
    });

    this.particles = this.particles.flatMap((particle) => {
      const next = stepParticle(particle, dt);
      if (next.life <= 0 || next.y > this.height + 80) return [];
      this.drawParticle(next);
      return [next];
    });

    if (this.particles.length > 1400) {
      this.particles.splice(0, this.particles.length - 1400);
    }

    if (!this.reducedMotion && time >= this.nextAuto && !document.hidden) {
      this.launch();
      this.nextAuto = time + Math.max(650, 2100 - this.intensity * 13) + Math.random() * 900;
    }

    requestAnimationFrame(this.tick);
  }
}
