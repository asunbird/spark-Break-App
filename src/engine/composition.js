const GOLDEN_RATIO = 0.61803398875;

const anchorPoints = [
  [1 / 3, 1 / 3],
  [2 / 3, 2 / 3],
  [1 - GOLDEN_RATIO, GOLDEN_RATIO],
  [GOLDEN_RATIO, 1 - GOLDEN_RATIO],
  [2 / 3, 1 / 3],
  [1 / 3, 2 / 3],
  [GOLDEN_RATIO, GOLDEN_RATIO],
];

const shapeTypes = ['circle', 'roundedRect', 'triangle', 'pill', 'arc'];

let nextShapeId = 0;

export function createComposition(width, height, palette) {
  const count = randomInt(5, 7);
  const points = [...anchorPoints].sort(() => Math.random() - 0.5).slice(0, count);
  const largeIndex = randomInt(0, count - 1);

  return points.map(([anchorX, anchorY], index) => {
    const anchor = index === largeIndex;
    const size = anchor ? randomBetween(0.15, 0.21) : randomBetween(0.055, 0.105);
    const colorIndex = anchor ? 0 : randomInt(1, palette.secondary.length);
    const color = colorAt(palette, colorIndex);
    const scale = Math.min(width, height);

    return {
      id: nextShapeId++,
      type: randomChoice(shapeTypes),
      x: clamp(anchorX * width + randomBetween(-22, 22), 50, width - 50),
      y: clamp(anchorY * height + randomBetween(-22, 22), 50, height - 50),
      w: size * scale * randomBetween(0.85, 1.25),
      h: size * scale * randomBetween(0.72, 1.15),
      rotation: randomBetween(-0.5, 0.5),
      color,
      colorIndex,
      vx: randomBetween(-0.35, 0.35),
      vy: randomBetween(-0.35, 0.35),
      angularVelocity: randomBetween(-0.002, 0.002),
      scale: 1,
      targetScale: 1,
      generation: 0,
      opacity: anchor ? 0.33 : randomBetween(0.78, 0.94),
      age: 0,
      interactive: true,
    };
  });
}

export function createShape(options) {
  return {
    id: nextShapeId++,
    type: 'circle',
    rotation: 0,
    vx: 0,
    vy: 0,
    angularVelocity: 0,
    scale: 1,
    targetScale: 1,
    generation: 0,
    opacity: 0.85,
    age: 0,
    interactive: true,
    ...options,
  };
}

export function colorAt(palette, index) {
  return index === 0 ? palette.accent : palette.secondary[(index - 1) % palette.secondary.length];
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

export function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

export function randomChoice(items) {
  return items[Math.floor(Math.random() * items.length)];
}
