function Icon({ name }) {
  const shared = {
    width: 19,
    height: 19,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const paths = {
    regenerate: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2" /></>,
    palette: <><path d="M12 3a9 9 0 1 0 0 18h1.1a1.9 1.9 0 0 0 1.4-3.2 1.8 1.8 0 0 1 1.4-3h1.2A4.9 4.9 0 0 0 22 10c0-3.9-4.5-7-10-7Z" /><path d="M7.5 11h.01M10 7.5h.01M15 8h.01M17.5 11h.01" /></>,
    gravity: <><path d="M12 3v13" /><path d="m7 12 5 5 5-5" /><path d="M5 21h14" /></>,
    zeroG: <><circle cx="12" cy="12" r="8.5" /><path d="M7 7l10 10M15 6l3 3M6 15l3 3" /></>,
    pause: <><path d="M9 5v14M15 5v14" /></>,
    play: <path d="m8 5 11 7-11 7V5Z" />,
    export: <><path d="M12 15V3m0 0L8 7m4-4 4 4" /><path d="M5 13v6h14v-6" /></>,
    trails: <><path d="M4 17c3-8 6-8 8-2s5 6 8-5" /><circle cx="5" cy="17" r="1" /></>,
  };

  return <svg {...shared}>{paths[name]}</svg>;
}

function ControlButton({ label, shortcut, active = false, onClick, children }) {
  return (
    <button
      className={`hud-button${active ? ' hud-button--active' : ''}`}
      type="button"
      aria-label={`${label}${shortcut ? ` (${shortcut})` : ''}`}
      title={`${label}${shortcut ? ` · ${shortcut}` : ''}`}
      onClick={onClick}
    >
      {children}
      <span className="hud-tooltip" role="tooltip">
        {label}<kbd>{shortcut}</kbd>
      </span>
    </button>
  );
}

export default function ControlHUD({
  palette,
  gravity,
  paused,
  motionTrails,
  onRegenerate,
  onCyclePalette,
  onToggleGravity,
  onTogglePaused,
  onExport,
  onToggleTrails,
}) {
  return (
    <nav className="control-hud" style={{ '--ui-tint': palette.uiTint }} aria-label="Artwork controls">
      <ControlButton label="Regenerate composition" shortcut="Space" onClick={onRegenerate}>
        <Icon name="regenerate" />
      </ControlButton>
      <ControlButton label="Cycle color palette" shortcut="C" onClick={onCyclePalette}>
        <Icon name="palette" />
      </ControlButton>
      <span className="hud-divider" aria-hidden="true" />
      <ControlButton label={gravity ? 'Switch to zero gravity' : 'Enable gentle gravity'} shortcut="G" active={gravity} onClick={onToggleGravity}>
        <Icon name={gravity ? 'gravity' : 'zeroG'} />
      </ControlButton>
      <ControlButton label={paused ? 'Resume animation' : 'Pause animation'} shortcut="P" active={paused} onClick={onTogglePaused}>
        <Icon name={paused ? 'play' : 'pause'} />
      </ControlButton>
      <ControlButton label={motionTrails ? 'Disable motion trails' : 'Enable motion trails'} active={motionTrails} onClick={onToggleTrails}>
        <Icon name="trails" />
      </ControlButton>
      <span className="hud-divider" aria-hidden="true" />
      <ControlButton label="Export artwork as PNG" shortcut="S" onClick={onExport}>
        <Icon name="export" />
      </ControlButton>
    </nav>
  );
}
