import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { lerpColor } from '../engine/colorSystem.js';
import { colorAt, createComposition, createShape } from '../engine/composition.js';
import {
  addDragSpark,
  addHarmonicShape,
  breakShape,
  emitRipple,
  updatePhysics,
} from '../engine/physicsEngine.js';

const CanvasStage = forwardRef(function CanvasStage(
  { palette, paused, gravity, motionTrails, onInteraction },
  forwardedRef,
) {
  const canvasRef = useRef(null);
  const shapesRef = useRef([]);
  const boundsRef = useRef({ width: 0, height: 0 });
  const pointerRef = useRef({
    x: -1000,
    y: -1000,
    active: false,
    down: false,
    dragged: false,
    downX: 0,
    downY: 0,
    lastSparkX: 0,
    lastSparkY: 0,
  });
  const paletteRef = useRef(palette);
  const colorsRef = useRef({ bg: palette.bg, accent: palette.accent, secondary: palette.secondary });
  const transitionRef = useRef(null);
  const optionsRef = useRef({ paused, gravity, motionTrails });

  useEffect(() => {
    optionsRef.current = { paused, gravity, motionTrails };
  }, [paused, gravity, motionTrails]);

  useEffect(() => {
    const previous = paletteRef.current;
    if (previous === palette) return;
    transitionRef.current = {
      startedAt: performance.now(),
      from: colorsRef.current,
      to: { bg: palette.bg, accent: palette.accent, secondary: palette.secondary },
    };
    paletteRef.current = palette;
    shapesRef.current = shapesRef.current.map((shape) => {
      if (shape.colorIndex < 0) return shape;
      return {
        ...shape,
        colorFrom: shape.color,
        colorTo: colorAt(palette, shape.colorIndex),
      };
    });
  }, [palette]);

  const regenerate = useCallback(() => {
    const { width, height } = boundsRef.current;
    if (!width || !height) return;
    shapesRef.current = createComposition(width, height, paletteRef.current);
  }, []);

  const exportArtwork = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `spark-break-${new Date().toISOString().slice(0, 10)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, []);

  useImperativeHandle(forwardedRef, () => ({ regenerate, exportArtwork }), [exportArtwork, regenerate]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { alpha: false });
    let frameId;
    let previousFrame = performance.now();
    let dpr = Math.max(1, window.devicePixelRatio || 1);

    function resize() {
      const previousBounds = boundsRef.current;
      const width = window.innerWidth;
      const height = window.innerHeight;
      dpr = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      boundsRef.current = { width, height };

      if (previousBounds.width && previousBounds.height) {
        const ratioX = width / previousBounds.width;
        const ratioY = height / previousBounds.height;
        const shapeScale = Math.sqrt(ratioX * ratioY);
        shapesRef.current.forEach((shape) => {
          shape.x *= ratioX;
          shape.y *= ratioY;
          shape.w *= shapeScale;
          shape.h *= shapeScale;
        });
      } else {
        shapesRef.current = createComposition(width, height, paletteRef.current);
      }
    }

    function animate(now) {
      const delta = (now - previousFrame) / 1000;
      previousFrame = now;
      const { width, height } = boundsRef.current;
      const transition = transitionRef.current;
      if (transition) {
        const progress = Math.min(1, (now - transition.startedAt) / 400);
        colorsRef.current = {
          bg: lerpColor(transition.from.bg, transition.to.bg, progress),
          accent: lerpColor(transition.from.accent, transition.to.accent, progress),
          secondary: transition.to.secondary.map((color, index) =>
            lerpColor(transition.from.secondary[index % transition.from.secondary.length], color, progress),
          ),
        };
        shapesRef.current.forEach((shape) => {
          if (shape.colorFrom && shape.colorTo) shape.color = lerpColor(shape.colorFrom, shape.colorTo, progress);
        });
        if (progress === 1) {
          shapesRef.current.forEach((shape) => {
            delete shape.colorFrom;
            delete shape.colorTo;
          });
          transitionRef.current = null;
        }
      }

      const currentOptions = optionsRef.current;
      if (!currentOptions.paused) {
        shapesRef.current = updatePhysics(shapesRef.current, delta, pointerRef.current, currentOptions, { width, height });
      }
      context.fillStyle = colorsRef.current.bg;
      context.globalAlpha = currentOptions.motionTrails ? 0.18 : 1;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
      shapesRef.current.forEach((shape) => drawShape(context, shape, pointerRef.current));
      frameId = window.requestAnimationFrame(animate);
    }

    resize();
    context.fillStyle = paletteRef.current.bg;
    context.fillRect(0, 0, boundsRef.current.width, boundsRef.current.height);
    frameId = window.requestAnimationFrame(animate);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const getCanvasPoint = useCallback((event) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }, []);

  const onPointerMove = useCallback((event) => {
    const point = getCanvasPoint(event);
    const pointer = pointerRef.current;
    const dx = point.x - pointer.x;
    const dy = point.y - pointer.y;
    pointer.x = point.x;
    pointer.y = point.y;
    pointer.active = true;
    if (pointer.down && Math.hypot(point.x - pointer.downX, point.y - pointer.downY) > 8) {
      pointer.dragged = true;
    }
    if (pointer.down && Math.hypot(point.x - pointer.lastSparkX, point.y - pointer.lastSparkY) > 13) {
      shapesRef.current = addDragSpark(
        shapesRef.current, point.x, point.y, dx, dy, paletteRef.current,
        boundsRef.current.width, boundsRef.current.height,
      );
      pointer.lastSparkX = point.x;
      pointer.lastSparkY = point.y;
      onInteraction();
    }
  }, [getCanvasPoint, onInteraction]);

  const onPointerDown = useCallback((event) => {
    const point = getCanvasPoint(event);
    pointerRef.current.down = true;
    pointerRef.current.dragged = false;
    pointerRef.current.downX = point.x;
    pointerRef.current.downY = point.y;
    pointerRef.current.lastSparkX = point.x;
    pointerRef.current.lastSparkY = point.y;
    canvasRef.current.setPointerCapture(event.pointerId);
  }, [getCanvasPoint]);

  const onPointerUp = useCallback((event) => {
    const point = getCanvasPoint(event);
    pointerRef.current.down = false;
    onInteraction();
    if (pointerRef.current.dragged) return;
    const hit = [...shapesRef.current].reverse().find((shape) => shape.interactive !== false && hitTest(shape, point.x, point.y));
    if (hit) {
      shapesRef.current = breakShape(
        shapesRef.current, hit, paletteRef.current,
        boundsRef.current.width, boundsRef.current.height,
      );
    } else {
      shapesRef.current = emitRipple(shapesRef.current, point.x, point.y);
      shapesRef.current = addHarmonicShape(
        shapesRef.current, point.x, point.y, paletteRef.current,
        boundsRef.current.width, boundsRef.current.height,
      );
      shapesRef.current.push(createShape({
        type: 'ripple',
        x: point.x,
        y: point.y,
        w: 20,
        h: 20,
        color: paletteRef.current.uiTint,
        colorIndex: -1,
        opacity: 0.56,
        generation: 3,
        interactive: false,
        life: 1,
        maxLife: 0.85,
      }));
    }
  }, [getCanvasPoint, onInteraction]);

  const onPointerLeave = useCallback(() => {
    if (!pointerRef.current.down) pointerRef.current.active = false;
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="canvas-stage"
      aria-label="Interactive generative artwork. Click a shape to break it into sparks."
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { pointerRef.current.down = false; }}
      onPointerLeave={onPointerLeave}
    />
  );
});

function hitTest(shape, x, y) {
  const dx = x - shape.x;
  const dy = y - shape.y;
  const radius = Math.max(shape.w, shape.h) * shape.scale * 0.58;
  return dx * dx + dy * dy <= radius * radius;
}

function drawShape(context, shape, pointer) {
  const proximity = pointer.active ? Math.max(0, 1 - Math.hypot(pointer.x - shape.x, pointer.y - shape.y) / 155) : 0;
  context.save();
  context.translate(shape.x, shape.y);
  context.rotate(shape.rotation);
  context.scale(shape.scale, shape.scale);
  context.globalAlpha = shape.opacity;

  if (shape.generation === 0) {
    context.shadowColor = shape.color;
    context.shadowBlur = 20 + proximity * 12;
    context.shadowOffsetY = 9;
  } else if (proximity > 0) {
    context.shadowColor = shape.color;
    context.shadowBlur = 18 * proximity;
  }
  context.fillStyle = shape.color;
  context.strokeStyle = shape.color;
  context.lineWidth = Math.max(2, shape.w * 0.07);
  context.beginPath();

  switch (shape.type) {
    case 'circle':
      context.ellipse(0, 0, shape.w / 2, shape.h / 2, 0, 0, Math.PI * 2);
      context.fill();
      break;
    case 'roundedRect':
      context.roundRect(-shape.w / 2, -shape.h / 2, shape.w, shape.h, Math.min(shape.h * 0.22, 24));
      context.fill();
      break;
    case 'triangle':
      context.moveTo(0, -shape.h / 2);
      context.lineTo(shape.w / 2, shape.h / 2);
      context.lineTo(-shape.w / 2, shape.h / 2);
      context.closePath();
      context.fill();
      break;
    case 'pill':
      context.roundRect(-shape.w / 2, -shape.h / 2, shape.w, shape.h, shape.h / 2);
      context.fill();
      break;
    case 'arc':
      context.arc(0, 0, Math.min(shape.w, shape.h) / 2, 0.15, Math.PI * 1.8);
      context.stroke();
      break;
    case 'ripple': {
      const spread = (1 - (shape.life ?? 0)) * 105;
      context.lineWidth = 1.5;
      context.ellipse(0, 0, shape.w / 2 + spread, shape.h / 2 + spread, 0, 0, Math.PI * 2);
      context.stroke();
      break;
    }
    default:
      context.ellipse(0, 0, shape.w / 2, shape.h / 2, 0, 0, Math.PI * 2);
      context.fill();
  }
  context.restore();
}

export default CanvasStage;
