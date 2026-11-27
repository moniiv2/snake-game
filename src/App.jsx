import { useState } from 'react';
import './App.css';
import { GameCanvas } from './components/GameCanvas';
import { HudBar } from './components/HudBar';
import { OverlayModal } from './components/OverlayModal';
import { TouchControls } from './components/TouchControls';
import { useSnakeGame } from './hooks/useSnakeGame';

function App() {
  const {
    status,
    score,
    highScore,
    combo,
    comboProgress,
    length,
    foodsEaten,
    isNewRecord,
    settings,
    theme,
    engineRef,
    updateSetting,
    startGame,
    togglePause,
    queueDirection,
    stepFrame,
    spawnRipple,
  } = useSnakeGame();

  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleOpenSettings = () => {
    if (status === 'playing') {
      togglePause();
    }
    setSettingsOpen(true);
  };

  const handleCloseSettings = () => {
    setSettingsOpen(false);
    if (status === 'paused') {
      togglePause();
    }
  };

  const themeVars = {
    '--bg-from': theme.bgGradient[0],
    '--bg-to': theme.bgGradient[1],
    '--accent': theme.accent,
    '--accent-alt': theme.accentAlt,
    '--ui-surface': theme.uiSurface,
    '--ui-border': theme.uiBorder,
    '--snake-glow': theme.snakeGlow,
    '--food-primary': theme.foodPrimary,
  };

  return (
    <div className='app-shell' style={themeVars}>
      {/* Animated Ambient Backdrop Orbs */}
      <div className='ambient-backdrop' aria-hidden='true'>
        <div className='ambient-orb orb-1' />
        <div className='ambient-orb orb-2' />
      </div>

      <main className='game-layout'>
        <HudBar
          score={score}
          highScore={highScore}
          combo={combo}
          comboProgress={comboProgress}
          length={length}
          status={status}
          settings={settings}
          onTogglePause={togglePause}
          onToggleMute={() => updateSetting({ muted: !settings.muted })}
          onToggleDpad={() => updateSetting({ showDpad: !settings.showDpad })}
          onOpenSettings={handleOpenSettings}
        />

        <div className='arena-wrapper'>
          <GameCanvas
            engineRef={engineRef}
            theme={theme}
            wallMode={settings.wallMode}
            status={status}
            stepFrame={stepFrame}
            queueDirection={queueDirection}
            spawnRipple={spawnRipple}
          />

          <OverlayModal
            status={status}
            settingsOpen={settingsOpen}
            score={score}
            highScore={highScore}
            foodsEaten={foodsEaten}
            length={length}
            isNewRecord={isNewRecord}
            settings={settings}
            onUpdateSetting={updateSetting}
            onStart={startGame}
            onResume={togglePause}
            onCloseSettings={handleCloseSettings}
          />
        </div>

        {settings.showDpad && <TouchControls onDirection={queueDirection} />}
      </main>
    </div>
  );
}
//my comment- its just a commet ignore

export default App;
