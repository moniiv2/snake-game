import { SPEED_MODES, WALL_MODES } from '../constants/gameConfig';
import { THEME_LIST } from '../constants/themes';
import { PlayIcon, RestartIcon, TrophyIcon } from './Icons';

export function OverlayModal({
  status,
  settingsOpen,
  score,
  highScore,
  foodsEaten,
  length,
  isNewRecord,
  settings,
  onUpdateSetting,
  onStart,
  onResume,
  onCloseSettings,
}) {
  const showOverlay =
    settingsOpen ||
    status === 'idle' ||
    status === 'paused' ||
    status === 'gameover';

  if (!showOverlay) return null;

  const isSettingsOnly = settingsOpen && status === 'playing';
  const speedList = Object.values(SPEED_MODES);
  const wallList = Object.values(WALL_MODES);

  return (
    <div className='overlay-backdrop' role='dialog' aria-modal='true'>
      <div className='overlay-card animate-pop-in'>
        {status === 'gameover' && !settingsOpen && (
          <>
            <div className='overlay-badge danger'>GAME OVER</div>
            {isNewRecord && (
              <div className='record-banner'>
                <TrophyIcon size={15} /> NEW HIGH SCORE!
              </div>
            )}
            <h2 className='overlay-title'>Run Summary</h2>
            <div className='summary-grid'>
              <div className='summary-box'>
                <span>SCORE</span>
                <strong>{score}</strong>
              </div>
              <div className='summary-box'>
                <span>BEST</span>
                <strong>{highScore}</strong>
              </div>
              <div className='summary-box'>
                <span>ORBS</span>
                <strong>{foodsEaten}</strong>
              </div>
              <div className='summary-box'>
                <span>LENGTH</span>
                <strong>{length}</strong>
              </div>
            </div>
          </>
        )}

        {status === 'paused' && !settingsOpen && (
          <>
            <div className='overlay-badge'>PAUSED</div>
            <h2 className='overlay-title'>Take a Breather</h2>
            <p className='overlay-subtitle'>
              Current Score: <strong>{score}</strong> • Best:{' '}
              <strong>{highScore}</strong>
            </p>
          </>
        )}

        {status === 'idle' && !settingsOpen && (
          <>
            <div className='overlay-badge'>ARCADE EDITION</div>
            <h1 className='overlay-hero'>SERPENT</h1>
            <p className='overlay-subtitle'>
              Chain combos, catch bonus stars, and glide smoothly across any
              screen.
            </p>
          </>
        )}

        {settingsOpen && (
          <>
            <div className='overlay-badge'>CUSTOMIZE</div>
            <h2 className='overlay-title'>Arena Settings</h2>
          </>
        )}

        {/* Mode & Theme Controls */}
        <div className='config-section'>
          <div className='config-row'>
            <span className='config-label'>SPEED</span>
            <div className='segmented-group'>
              {speedList.map((sp) => (
                <button
                  key={sp.id}
                  type='button'
                  className={`seg-btn ${settings.speedMode === sp.id ? 'is-selected' : ''}`}
                  onClick={() => onUpdateSetting({ speedMode: sp.id })}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>

          <div className='config-row'>
            <span className='config-label'>ARENA</span>
            <div className='segmented-group'>
              {wallList.map((wm) => (
                <button
                  key={wm.id}
                  type='button'
                  className={`seg-btn ${settings.wallMode === wm.id ? 'is-selected' : ''}`}
                  onClick={() => onUpdateSetting({ wallMode: wm.id })}
                >
                  {wm.label}
                </button>
              ))}
            </div>
          </div>

          <div className='config-row'>
            <span className='config-label'>THEME</span>
            <div className='theme-swatches'>
              {THEME_LIST.map((t) => (
                <button
                  key={t.id}
                  type='button'
                  className={`swatch-btn ${settings.themeId === t.id ? 'is-selected' : ''}`}
                  onClick={() => onUpdateSetting({ themeId: t.id })}
                  title={t.name}
                  aria-label={`${t.name} theme`}
                >
                  <span
                    className='swatch-dot'
                    style={{
                      background: `linear-gradient(135deg, ${t.snakeHead}, ${t.foodPrimary})`,
                    }}
                  />
                  <span className='swatch-name'>{t.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='overlay-actions'>
          {isSettingsOnly ? (
            <button type='button' className='cta-btn' onClick={onCloseSettings}>
              <PlayIcon size={18} />
              Back to Game
            </button>
          ) : status === 'paused' ? (
            <>
              <button
                type='button'
                className='cta-btn'
                onClick={() => {
                  onCloseSettings();
                  onResume;
                }}
              >
                <PlayIcon size={18} />
                Resume
              </button>
              <button
                type='button'
                className='secondary-btn'
                onClick={() => {
                  onCloseSettings();
                  onStart();
                }}
              >
                <RestartIcon size={17} />
                Restart
              </button>
            </>
          ) : status === 'gameover' ? (
            <button
              type='button'
              className='cta-btn'
              onClick={() => {
                onCloseSettings();
                onStart();
              }}
            >
              <RestartIcon size={18} />
              Play Again
            </button>
          ) : (
            <button
              type='button'
              className='cta-btn'
              onClick={() => {
                onCloseSettings();
                onStart();
              }}
            >
              <PlayIcon size={18} />
              Start Game
            </button>
          )}
        </div>

        <p className='controls-hint'>
          <span>Arrows / WASD</span>
          <span>•</span>
          <span>Swipe Board</span>
          <span>•</span>
          <span>Space: Pause</span>
        </p>
      </div>
    </div>
  );
}
