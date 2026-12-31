import { useCallback, useEffect, useRef, useState } from 'react';
import CanvasStage from './components/CanvasStage.jsx';
import ControlHUD from './components/ControlHUD.jsx';
import { generatePalette, palettes } from './engine/colorSystem.js';

const ONBOARDING_KEY = 'spark-break-onboarded';

export default function App() {
  const stageRef = useRef(null);
  const interactedRef = useRef(false);
  const paletteCursorRef = useRef(0);
  const [palette, setPalette] = useState(palettes[0]);
  const [gravity, setGravity] = useState(false);
  const [paused, setPaused] = useState(false);
  const [motionTrails, setMotionTrails] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(
    () => window.localStorage.getItem(ONBOARDING_KEY) === 'true',
  );
  interactedRef.current = hasInteracted;
  const markInteracted = useCallback(() => {
    if (interactedRef.current) return;
    interactedRef.current = true;
    window.localStorage.setItem(ONBOARDING_KEY, 'true');
    setHasInteracted(true);
  }, []);

  const cyclePalette = useCallback(() => {
    const paletteCount = palettes.length + 1;
    paletteCursorRef.current = (paletteCursorRef.current + 1) % paletteCount;
    setPalette(
      paletteCursorRef.current === palettes.length
        ? generatePalette()
        : palettes[paletteCursorRef.current],
    );
    markInteracted();
  }, [markInteracted]);

  const regenerate = useCallback(() => {
    stageRef.current?.regenerate();
    markInteracted();
  }, [markInteracted]);

  const exportArtwork = useCallback(() => {
    stageRef.current?.exportArtwork();
    markInteracted();
  }, [markInteracted]);

  const toggleGravity = useCallback(() => {
    setGravity((enabled) => !enabled);
    markInteracted();
  }, [markInteracted]);

  const togglePaused = useCallback(() => {
    setPaused((isPaused) => !isPaused);
    markInteracted();
  }, [markInteracted]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.repeat || ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      switch (event.key.toLowerCase()) {
        case ' ':
          event.preventDefault();
          regenerate();
          break;
        case 'c':
          cyclePalette();
          break;
        case 'g':
          toggleGravity();
          break;
        case 'p':
          togglePaused();
          break;
        case 's':
          exportArtwork();
          break;
        default:
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cyclePalette, exportArtwork, regenerate, toggleGravity, togglePaused]);

  return (
    <main className="app-shell">
      <CanvasStage
        ref={stageRef}
        palette={palette}
        paused={paused}
        gravity={gravity}
        motionTrails={motionTrails}
        onInteraction={markInteracted}
      />
      <div className="grain-overlay" aria-hidden="true" />
      <header className="brand-mark" aria-label="Spark Break generative art">
        <span className="brand-mark__spark" aria-hidden="true">✳</span>
        <span>SPARK BREAK</span>
      </header>
      <div className="palette-label" aria-live="polite">
        <span className="palette-label__dot" style={{ backgroundColor: palette.accent }} />
        {palette.name}
      </div>
      <p className={`onboarding ${hasInteracted ? 'onboarding--hidden' : ''}`} aria-hidden={hasInteracted}>
        Click any shape to spark &amp; break
      </p>
      <ControlHUD
        palette={palette}
        gravity={gravity}
        paused={paused}
        motionTrails={motionTrails}
        onRegenerate={regenerate}
        onCyclePalette={cyclePalette}
        onToggleGravity={toggleGravity}
        onTogglePaused={togglePaused}
        onExport={exportArtwork}
        onToggleTrails={() => {
          setMotionTrails((enabled) => !enabled);
          markInteracted();
        }}
      />
    </main>
  );
}
