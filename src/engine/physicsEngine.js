import { shiftColor } from './colorSystem.js';
import { createShape, randomBetween, randomChoice, randomInt } from './composition.js';

export const MAX_GENERATION = 3;
const FRICTION = 0.95;
const MAX_SHAPES = 120;
const shapeTypes = ['circle', 'roundedRect', 'triangle', 'pill', 'arc'];

export function breakShape(shapes, shape, palette, width, height) {
  const remaining = shapes.filter((item) => item.id !== shape.id);
  if (shape.generation >= MAX_GENERATION) {
    shape.life = Math.min(shape.life ?? 1, 0.7);
    shape.opacity = Math.min(shape.opacity, 0.55);
    return remaining;
  }

  const count = randomInt(3, 6);
  const angleOffset = Math.random() * Math.PI * 2;
  for (let index = 0; index < count; index += 1) {
    const angle = angleOffset + (Math.PI * 2 * index) / count + randomBetween(-0.3, 0.3);
    const speed = randomBetween(2.1, 5.2);
    const size = randomBetween(0.26, 0.43);
    const color = shiftColor(shape.color, randomBetween(-0.2, 0.25));
    remaining.push(createShape({
      type: randomChoice(shapeTypes),
      x: shape.x + Math.cos(angle) * shape.w * 0.16,
      y: shape.y + Math.sin(angle) * shape.h * 0.16,
      w: Math.max(7, shape.w * size),
      h: Math.max(7, shape.h * size),
      rotation: shape.rotation + randomBetween(-1.2, 1.2),
      color,
      colorIndex: shape.colorIndex,
      vx: shape.vx + Math.cos(angle) * speed,
      vy: shape.vy + Math.sin(angle) * speed,
      angularVelocity: randomBetween(-0.035, 0.035),
      generation: shape.generation + 1,
      opacity: Math.max(0.55, shape.opacity),
      life: 1,
      maxLife: randomBetween(4.5, 7.5),
    }));
  }
  return trimCrowdedSparks(remaining, width, height);
}

export function addHarmonicShape(shapes, x, y, palette, width, height) {
  const colorIndex = randomInt(0, palette.secondary.length);
  const source = shapes.find((shape) => shape.generation === 0) ?? shapes[0];
  const size = source ? Math.min(source.w, source.h) * randomBetween(0.42, 0.72) : Math.min(width, height) * 0.08;
  const angle = Math.random() * Math.PI * 2;
  const color = colorIndex === 0 ? palette.accent : palette.secondary[colorIndex - 1];
  return trimCrowdedSparks([
    ...shapes,
    createShape({
      type: randomChoice(shapeTypes),
      x,
      y,
      w: size,
      h: size * randomBetween(0.72, 1.2),
      color,
      colorIndex,
      vx: Math.cos(angle) * 0.45,
      vy: Math.sin(angle) * 0.45,
      angularVelocity: randomBetween(-0.008, 0.008),
      opacity: 0.88,
    }),
  ], width, height);
}

export function emitRipple(shapes, x, y) {
  return shapes.map((shape) => {
    const dx = shape.x - x;
    const dy = shape.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance > 220 || distance < 1) return shape;
    const strength = (1 - distance / 220) * 2;
    return {
      ...shape,
      vx: shape.vx + (dx / distance) * strength,
      vy: shape.vy + (dy / distance) * strength,
      targetScale: Math.min(1.12, shape.targetScale + 0.08 * (1 - distance / 220)),
    };
  });
}

export function addDragSpark(shapes, x, y, dx, dy, palette, width, height) {
  const spark = createShape({
    x,
    y,
    w: randomBetween(3, 7),
    h: randomBetween(3, 7),
    color: randomChoice([palette.accent, ...palette.secondary]),
    colorIndex: -1,
    vx: dx * 0.12 + randomBetween(-0.5, 0.5),
    vy: dy * 0.12 + randomBetween(-0.5, 0.5),
    opacity: 0.8,
    generation: 3,
    life: 0.65,
    maxLife: 0.65,
    interactive: false,
  });

  const bumped = shapes.map((shape) => {
    const distance = Math.hypot(shape.x - x, shape.y - y);
    if (distance > shape.w * 0.55 + 12) return shape;
    return { ...shape, vx: shape.vx + dx * 0.09, vy: shape.vy + dy * 0.09 };
  });
  return trimCrowdedSparks([...bumped, spark], width, height);
}

export function updatePhysics(shapes, delta, pointer, options, bounds) {
  const step = Math.min(delta, 0.04) * 60;
  const crowded = shapes.length > 60;

  return shapes.flatMap((shape) => {
    const next = { ...shape };
    next.age += delta;
    next.scale += (next.targetScale - next.scale) * Math.min(1, step * 0.13);
    next.targetScale += (1 - next.targetScale) * Math.min(1, step * 0.025);

    if (next.life !== undefined) {
      next.life -= delta / (next.maxLife ?? 5);
      next.opacity *= Math.max(0.86, 1 - delta * 0.28);
      if (next.life <= 0 || (crowded && next.generation >= MAX_GENERATION && next.opacity < 0.32)) return [];
    }

    if (!options.paused) {
      next.vy += options.gravity ? 0.055 * step : Math.sin(next.age * 0.55 + next.id) * 0.002 * step;

      if (pointer?.active && next.interactive !== false) {
        const dx = next.x - pointer.x;
        const dy = next.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        const radius = 155;
        if (distance > 1 && distance < radius) {
          const force = (1 - distance / radius) * 0.11 * step;
          next.vx += (dx / distance) * force;
          next.vy += (dy / distance) * force;
          next.targetScale = Math.max(next.targetScale, 1.035);
        }
      }

      next.vx *= Math.pow(FRICTION, step);
      next.vy *= Math.pow(FRICTION, step);
      next.x += next.vx * step;
      next.y += next.vy * step;
      next.rotation += next.angularVelocity * step;

      const radiusX = Math.max(8, next.w * next.scale * 0.55);
      const radiusY = Math.max(8, next.h * next.scale * 0.55);
      if (next.x < radiusX || next.x > bounds.width - radiusX) {
        next.vx *= -0.82;
        next.x = Math.max(radiusX, Math.min(bounds.width - radiusX, next.x));
      }
      if (options.gravity && next.y + radiusY > bounds.height) {
        next.y = bounds.height - radiusY;
        next.vy *= -0.74;
      } else if (next.y < radiusY || next.y > bounds.height - radiusY) {
        next.vy *= -0.82;
        next.y = Math.max(radiusY, Math.min(bounds.height - radiusY, next.y));
      }
    }
    return [next];
  });
}

function trimCrowdedSparks(shapes, width, height) {
  if (shapes.length <= MAX_SHAPES) return shapes;
  return shapes.filter((shape) => shape.generation < MAX_GENERATION || shape.life === undefined)
    .slice(-MAX_SHAPES);
}
