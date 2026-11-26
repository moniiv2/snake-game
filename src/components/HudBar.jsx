import {
  GamepadIcon,
  PauseIcon,
  PlayIcon,
  SlidersIcon,
  TrophyIcon,
  VolumeIcon,
} from './Icons';

export function HudBar({
  score,
  highScore,
  combo,
  comboProgress,
  length,
  status,
  settings,
  onTogglePause,
  onToggleMute,
  onToggleDpad,
  onOpenSettings,
}) {
  return (
    <header className='hud-bar'>
      <div className='hud-stats'>
        <div className='stat-pill stat-score'>
          <span className='stat-label'>SCORE</span>
          <span key={score} className='stat-value score-pop'>
            {score}
          </span>
        </div>

        <div className='stat-pill'>
          <span className='stat-label'>
            <TrophyIcon size={12} /> BEST
          </span>
          <span className='stat-value'>{highScore}</span>
        </div>

        <div className='stat-pill stat-length'>
          <span className='stat-label'>LEN</span>
          <span key={length} className='stat-value score-pop'>
            {length}
          </span>
        </div>

        <div
          className={`combo-pill ${combo > 1 ? 'combo-active' : ''}`}
          aria-label={`Combo multiplier ${combo}x`}
        >
          <div className='combo-top'>
            <span className='combo-tag'>COMBO</span>
            <span key={combo} className='combo-mult score-pop'>
              x{combo}
            </span>
          </div>
          <div className='combo-track'>
            <div
              className='combo-fill'
              style={{ width: `${Math.round(comboProgress * 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className='hud-actions'>
        <button
          type='button'
          className={`icon-btn ${settings.showDpad ? 'is-active' : ''}`}
          onClick={onToggleDpad}
          title='Toggle On-Screen D-Pad'
          aria-label='Toggle On-Screen D-Pad'
        >
          <GamepadIcon size={17} />
        </button>

        <button
          type='button'
          className='icon-btn'
          onClick={onToggleMute}
          title={settings.muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
          aria-label={settings.muted ? 'Unmute Sound' : 'Mute Sound'}
        >
          <VolumeIcon muted={settings.muted} size={17} />
        </button>

        <button
          type='button'
          className='icon-btn'
          onClick={onOpenSettings}
          title='Customize Game'
          aria-label='Customize Game'
        >
          <SlidersIcon size={17} />
        </button>

        {(status === 'playing' || status === 'paused') && (
          <button
            type='button'
            className='icon-btn primary-icon-btn'
            onClick={onTogglePause}
            title={status === 'paused' ? 'Resume (Space)' : 'Pause (Space)'}
            aria-label={status === 'paused' ? 'Resume' : 'Pause'}
          >
            {status === 'paused' ? (
              <PlayIcon size={17} />
            ) : (
              <PauseIcon size={17} />
            )}
          </button>
        )}
      </div>
    </header>
  );
}
