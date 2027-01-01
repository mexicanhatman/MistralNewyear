import test from 'node:test';
import assert from 'node:assert/strict';
import { createExplosion, createShell, shouldExplode, stepParticle, stepShell } from '../src/fireworks.js';

const closeTo = (actual, expected, tolerance = 0.0001) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} was not within ${tolerance} of ${expected}`);
};

test('a shell follows its arc and explodes near the target', () => {
  let shell = createShell({
    targetX: 400,
    targetY: 200,
    height: 800,
    startX: 400,
    palette: ['#ffffff'],
    random: () => 0.5
  });
  let steps = 0;

  while (!shouldExplode(shell) && steps < 180) {
    shell = stepShell(shell, 1 / 60);
    steps += 1;
  }

  assert.ok(shouldExplode(shell));
  assert.ok(Math.abs(shell.y - 200) < 8);
  assert.equal(shell.x, 400);
  assert.ok(shell.trail.length > 0 && shell.trail.length <= 8);
});

test('an explosion creates a finite, colorful particle ring', () => {
  const particles = createExplosion({
    x: 100,
    y: 120,
    color: '#c4b5fd',
    palette: ['#c4b5fd', '#67e8f9']
  }, { intensity: 50, random: () => 0.5 });

  assert.equal(particles.length, 78);
  for (const particle of particles) {
    assert.ok(Number.isFinite(particle.vx));
    assert.ok(Number.isFinite(particle.vy));
    assert.ok(particle.life > 0);
    assert.equal(particle.life, particle.maxLife);
    assert.ok(['#c4b5fd', '#67e8f9'].includes(particle.color));
  }
});

test('reduced motion creates a smaller, shorter explosion', () => {
  const shell = { x: 0, y: 0, color: '#ffffff', palette: ['#ffffff'] };
  const reduced = createExplosion(shell, { reducedMotion: true, random: () => 0.5 });
  const full = createExplosion(shell, { intensity: 100, random: () => 0.5 });
  assert.equal(reduced.length, 26);
  assert.ok(reduced.length < full.length);
  assert.ok(reduced[0].maxLife < full[0].maxLife);
});

test('particle steps apply velocity, gravity, drag, and lifetime', () => {
  const particle = {
    x: 0,
    y: 0,
    vx: 10,
    vy: 0,
    gravity: 100,
    drag: 0,
    life: 1,
    maxLife: 1
  };
  const next = stepParticle(particle, 0.1);
  closeTo(next.x, 1);
  closeTo(next.y, 1);
  closeTo(next.vx, 10);
  closeTo(next.vy, 10);
  closeTo(next.life, 0.9);
  assert.equal(particle.life, 1);
});

test('drag slows particles without changing their color or size', () => {
  const particle = {
    x: 5,
    y: 8,
    vx: 10,
    vy: -4,
    gravity: 0,
    drag: 2,
    life: 2,
    maxLife: 2,
    color: '#ffffff',
    size: 2
  };
  const next = stepParticle(particle, 0.5);
  closeTo(next.vx, 10 * Math.exp(-1));
  closeTo(next.vy, -4 * Math.exp(-1));
  assert.equal(next.color, particle.color);
  assert.equal(next.size, particle.size);
});
