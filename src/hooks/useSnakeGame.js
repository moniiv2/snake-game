import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BONUS_LIFETIME_MS,
  BONUS_MIN_LIFETIME_MS,
  BONUS_SPAWN_EVERY,
  COMBO_WINDOW_MS,
  DIRECTIONS,
  GRID_SIZE,
  SPEED_MODES,
  STORAGE_KEYS,
} from '../constants/gameConfig';
import { THEMES } from '../constants/themes';
import { soundEngine } from '../utils/sound';
import { getFreeCell, isOppositeDirection } from '../utils/snakeMath';

function createInitialSnake() {
  const cy = Math.floor(GRID_SIZE / 2);
  const cx = Math.floor(GRID_SIZE / 2) - 1;
  return [
    { x: cx + 2, y: cy },
    { x: cx + 1, y: cy },
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
  ];
}

function createAmbientMotes(count = 24) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * GRID_SIZE,
    y: Math.random() * GRID_SIZE,
    vx: (Math.random() - 0.5) * 0.25,
    vy: (Math.random() - 0.5) * 0.25,
    size: 0.8 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
  }));
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    const isTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const defaults = {
      themeId: 'neon',
      speedMode: 'classic',
      wallMode: 'wrap',
      muted: false,
      showDpad: isTouch,
    };
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return {
      themeId: 'neon',
      speedMode: 'classic',
      wallMode: 'walls',
      muted: false,
      showDpad: false,
    };
  }
}

function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HIGH_SCORES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function createEngineState() {
  return {
    snake: createInitialSnake(),
    prevSnake: createInitialSnake(),
    direction: DIRECTIONS.RIGHT,
    inputQueue: [],
    food: { x: 14, y: 10 },
    foodSpawnAt: 0,
    bonusFood: null,
    bonusSpawnAt: 0,
    bonusLifetimeMs: BONUS_LIFETIME_MS,
    foodsEaten: 0,
    activePlayMs: 0,
    score: 0,
    combo: 1,
    lastEatAt: 0,
    tickDuration: SPEED_MODES.classic.baseMs,
    lastTickAt: 0,
    tickAlpha: 1,
    hitNewRecord: false,
    crashedAt: 0,
    pulses: [],
    particles: [],
    rings: [],
    popups: [],
    ripples: [],
    motes: createAmbientMotes(26),
    shake: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
  };
}

function advanceVisualFx(engine, dtSec) {
  for (let i = engine.pulses.length - 1; i >= 0; i--) {
    engine.pulses[i].progress += dtSec * engine.pulses[i].speed;
    if (engine.pulses[i].progress > 1.15) {
      engine.pulses.splice(i, 1);
    }
  }

  for (let i = engine.particles.length - 1; i >= 0; i--) {
    const p = engine.particles[i];
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.vx *= Math.pow(0.08, dtSec);
    p.vy *= Math.pow(0.08, dtSec);
    if (p.confetti) {
      p.vy += 3.2 * dtSec;
      p.rotation += p.rotSpeed * dtSec;
    }
    p.life -= p.decay * dtSec;
    if (p.life <= 0) {
      engine.particles.splice(i, 1);
    }
  }

  for (let i = engine.rings.length - 1; i >= 0; i--) {
    const r = engine.rings[i];
    r.radius += (r.maxRadius - r.radius) * Math.min(1, dtSec * 8.5);
    r.alpha -= dtSec * 2.1;
    if (r.alpha <= 0) {
      engine.rings.splice(i, 1);
    }
  }

  for (let i = engine.popups.length - 1; i >= 0; i--) {
    const pop = engine.popups[i];
    pop.y -= dtSec * 1.45;
    pop.life -= dtSec * 1.2;
    if (pop.life <= 0) {
      engine.popups.splice(i, 1);
    }
  }

  for (let i = engine.ripples.length - 1; i >= 0; i--) {
    const rp = engine.ripples[i];
    rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, dtSec * 10);
    rp.alpha -= dtSec * 1.8;
    if (rp.alpha <= 0) {
      engine.ripples.splice(i, 1);
    }
  }

  for (const m of engine.motes) {
    m.x = (m.x + m.vx * dtSec + GRID_SIZE) % GRID_SIZE;
    m.y = (m.y + m.vy * dtSec + GRID_SIZE) % GRID_SIZE;
  }

  engine.shake *= Math.pow(0.002, dtSec);
  if (engine.shake < 0.08) engine.shake = 0;
  engine.flashAlpha = Math.max(0, engine.flashAlpha - dtSec * 1.2);
}

export function useSnakeGame() {
  const [settings, setSettings] = useState(loadSettings);
  const [highScores, setHighScores] = useState(loadHighScores);

  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused' | 'gameover'
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [comboProgress, setComboProgress] = useState(0);
  const [length, setLength] = useState(4);
  const [foodsEaten, setFoodsEaten] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  const modeKey = `${settings.speedMode}:${settings.wallMode}`;
  const highScore = highScores[modeKey] || 0;
  const theme = THEMES[settings.themeId] || THEMES.neon;

  const statusRef = useRef(status);
  const settingsRef = useRef(settings);
  const highScoreRef = useRef(highScore);

  // High-frequency mutable engine state (rendered at 60fps+ without React churn)
  const engineRef = useRef(null);
  if (engineRef.current === null) {
    engineRef.current = createEngineState();
  }

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  useEffect(() => {
    const now = performance.now();
    if (engineRef.current) {
      engineRef.current.foodSpawnAt = now;
      engineRef.current.lastTickAt = now;
    }
  }, []);

  useEffect(() => {
    soundEngine.setMuted(settings.muted);
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const updateSetting = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const spawnParticles = useCallback(
    (gx, gy, color, count = 18, options = {}) => {
      const engine = engineRef.current;
      const { speed = 5.5, size = 3.5, confetti = false } = options;
      const palette = confetti
        ? ['#34d399', '#38bdf8', '#fbbf24', '#fb7185', '#c084fc']
        : [color, '#ffffff'];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const vel = speed * (0.45 + Math.random() * 0.85);
        engine.particles.push({
          x: gx + 0.5,
          y: gy + 0.5,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel,
          life: 1,
          decay: 1.4 + Math.random() * 1.1,
          size: size * (0.65 + Math.random() * 0.8),
          color: palette[Math.floor(Math.random() * palette.length)],
          confetti,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 10,
        });
      }
    },
    [],
  );

  const spawnRing = useCallback((gx, gy, color, maxRadius = 2.8) => {
    engineRef.current.rings.push({
      x: gx + 0.5,
      y: gy + 0.5,
      radius: 0.25,
      maxRadius,
      alpha: 0.9,
      color,
    });
  }, []);

  const spawnPopup = useCallback((gx, gy, text, color, scale = 1) => {
    engineRef.current.popups.push({
      x: gx + 0.5,
      y: gy + 0.15,
      text,
      color,
      life: 1,
      scale,
    });
  }, []);

  const spawnRipple = useCallback((nx, ny, color) => {
    engineRef.current.ripples.push({
      nx,
      ny,
      radius: 4,
      maxRadius: 48,
      alpha: 0.55,
      color,
    });
  }, []);

  const resetBoard = useCallback((autoPlay = true) => {
    const now = performance.now();
    const initialSnake = createInitialSnake();
    const food = getFreeCell(initialSnake, GRID_SIZE) || { x: 14, y: 10 };
    const speedCfg =
      SPEED_MODES[settingsRef.current.speedMode] || SPEED_MODES.classic;

    const engine = engineRef.current;
    engine.snake = initialSnake.map((s) => ({ ...s }));
    engine.prevSnake = initialSnake.map((s) => ({ ...s }));
    engine.direction = DIRECTIONS.RIGHT;
    engine.inputQueue = [];
    engine.food = food;
    engine.foodSpawnAt = now;
    engine.bonusFood = null;
    engine.bonusSpawnAt = 0;
    engine.bonusLifetimeMs = BONUS_LIFETIME_MS;
    engine.foodsEaten = 0;
    engine.activePlayMs = 0;
    engine.score = 0;
    engine.combo = 1;
    engine.lastEatAt = 0;
    engine.tickDuration = speedCfg.baseMs;
    engine.lastTickAt = now;
    engine.tickAlpha = autoPlay ? 0 : 1;
    engine.hitNewRecord = false;
    engine.crashedAt = 0;
    engine.pulses = [];
    engine.particles = [];
    engine.rings = [];
    engine.popups = [];
    engine.shake = 0;
    engine.flashAlpha = 0;

    setScore(0);
    setCombo(1);
    setComboProgress(0);
    setLength(initialSnake.length);
    setFoodsEaten(0);
    setIsNewRecord(false);

    if (autoPlay) {
      soundEngine.playStart();
      setStatus('playing');
    } else {
      setStatus('idle');
    }
  }, []);

  const startGame = useCallback(() => {
    resetBoard(true);
  }, [resetBoard]);

  const togglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') {
        engineRef.current.lastTickAt = performance.now();
        return 'playing';
      }
      return prev;
    });
  }, []);

  const queueDirection = useCallback(
    (nextDir) => {
      if (!nextDir) return;
      if (statusRef.current === 'idle') {
        resetBoard(true);
        // Allow starting directly with an immediate non-opposite turn
        if (
          !isOppositeDirection(nextDir, DIRECTIONS.RIGHT) &&
          nextDir.name !== 'RIGHT'
        ) {
          engineRef.current.inputQueue.push(nextDir);
        }
        return;
      }
      if (statusRef.current !== 'playing') return;

      const engine = engineRef.current;
      const queue = engine.inputQueue;
      const lastPlanned =
        queue.length > 0 ? queue[queue.length - 1] : engine.direction;

      if (
        lastPlanned.name === nextDir.name ||
        isOppositeDirection(lastPlanned, nextDir)
      ) {
        return;
      }

      if (queue.length < 2) {
        queue.push(nextDir);
        soundEngine.playTurn();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(6);
        }
        const now = performance.now();
        if (
          queue.length === 1 &&
          now - engine.lastTickAt >= engine.tickDuration * 0.6
        ) {
          engine.lastTickAt = now - engine.tickDuration;
        }
      }
    },
    [resetBoard],
  );

  // Step discrete game logic forward by one grid tick
  const stepTick = useCallback(
    (now) => {
      const engine = engineRef.current;
      const curSettings = settingsRef.current;
      const activeTheme = THEMES[curSettings.themeId] || THEMES.neon;
      const speedCfg =
        SPEED_MODES[curSettings.speedMode] || SPEED_MODES.classic;

      // Consume next buffered turn
      if (engine.inputQueue.length > 0) {
        engine.direction = engine.inputQueue.shift();
      }

      // Snapshot previous positions for smooth interpolation
      engine.prevSnake = engine.snake.map((seg) => ({ ...seg }));

      const head = engine.snake[0];
      let nextX = head.x + engine.direction.x;
      let nextY = head.y + engine.direction.y;

      // Wall check or Portal wrap
      if (curSettings.wallMode === 'wrap') {
        nextX = ((nextX % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
        nextY = ((nextY % GRID_SIZE) + GRID_SIZE) % GRID_SIZE;
      } else if (
        nextX < 0 ||
        nextX >= GRID_SIZE ||
        nextY < 0 ||
        nextY >= GRID_SIZE
      ) {
        // Wall crash!
        engine.crashedAt = now;
        engine.shake = 12;
        engine.flashAlpha = 0.28;
        engine.flashColor = '#ef4444';
        spawnParticles(head.x, head.y, '#ef4444', 30, { speed: 7, size: 4.5 });
        spawnRing(head.x, head.y, '#ef4444', 3.6);
        soundEngine.playCrash();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([40, 30, 60]);
        }
        setStatus('gameover');
        return false;
      }

      const willEatFood = nextX === engine.food.x && nextY === engine.food.y;
      const willEatBonus =
        engine.bonusFood &&
        nextX === engine.bonusFood.x &&
        nextY === engine.bonusFood.y;

      // Self-collision check (tail vacates its cell unless we are growing)
      const bodyToCheck =
        willEatFood || willEatBonus
          ? engine.snake
          : engine.snake.slice(0, engine.snake.length - 1);

      const hitSelf = bodyToCheck.some(
        (seg) => seg.x === nextX && seg.y === nextY,
      );
      if (hitSelf) {
        engine.crashedAt = now;
        engine.shake = 12;
        engine.flashAlpha = 0.28;
        engine.flashColor = '#ef4444';
        spawnParticles(nextX, nextY, activeTheme.snakeHead, 28, {
          speed: 6.5,
          size: 4,
        });
        spawnRing(nextX, nextY, '#ef4444', 3.4);
        soundEngine.playCrash();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([40, 30, 60]);
        }
        setStatus('gameover');
        return false;
      }

      // Move snake forward
      const newHead = { x: nextX, y: nextY };
      const nextSnake = [newHead, ...engine.snake];
      if (!willEatFood && !willEatBonus) {
        nextSnake.pop();
      }
      engine.snake = nextSnake;

      // Expire bonus food if timed out
      if (
        engine.bonusFood &&
        now - engine.bonusSpawnAt > (engine.bonusLifetimeMs || BONUS_LIFETIME_MS)
      ) {
        spawnParticles(
          engine.bonusFood.x,
          engine.bonusFood.y,
          activeTheme.bonusPrimary,
          10,
          { speed: 3, size: 2.5 },
        );
        engine.bonusFood = null;
      }

      // Handle eating food or bonus
      if (willEatFood || willEatBonus) {
        const withinCombo =
          engine.lastEatAt > 0 && now - engine.lastEatAt <= COMBO_WINDOW_MS;
        const nextCombo = withinCombo ? Math.min(6, engine.combo + 1) : 1;
        engine.combo = nextCombo;
        engine.lastEatAt = now;

        const points = willEatBonus ? 50 * nextCombo : 10 * nextCombo;
        engine.score += points;

        // Spawn digestion wave traveling down the body
        engine.pulses.push({
          progress: 0,
          speed: 1.5,
          strength: willEatBonus ? 0.42 : 0.3,
        });

        if (willEatFood) {
          engine.foodsEaten += 1;
          setFoodsEaten(engine.foodsEaten);
          spawnParticles(nextX, nextY, activeTheme.foodPrimary, 20, {
            speed: 5.8,
            size: 3.6,
          });
          spawnRing(nextX, nextY, activeTheme.foodPrimary, 2.7);
          spawnPopup(
            nextX,
            nextY,
            nextCombo > 1 ? `+${points} x${nextCombo}` : `+${points}`,
            nextCombo > 1 ? activeTheme.bonusPrimary : activeTheme.foodPrimary,
            nextCombo > 1 ? 1.15 : 1,
          );
          engine.shake = Math.max(engine.shake, 3.2);
          soundEngine.playEat(nextCombo);

          // Speed is updated continuously in stepFrame from foodsEaten + activePlayMs

          // Spawn next regular food
          const occupied = engine.bonusFood
            ? [...engine.snake, engine.bonusFood]
            : engine.snake;
          const nextFood = getFreeCell(occupied, GRID_SIZE);
          if (nextFood) {
            engine.food = nextFood;
            engine.foodSpawnAt = now;
          } else {
            // Board filled! Victory-style record celebration
            spawnParticles(nextX, nextY, activeTheme.bonusPrimary, 50, {
              speed: 8,
              size: 5,
              confetti: true,
            });
            setStatus('gameover');
            return false;
          }

          // Spawn bonus star periodically
          if (
            engine.foodsEaten % BONUS_SPAWN_EVERY === 0 &&
            !engine.bonusFood
          ) {
            const bonusCell = getFreeCell(
              [...engine.snake, engine.food],
              GRID_SIZE,
            );
            if (bonusCell) {
              const speedRatio = engine.tickDuration / speedCfg.baseMs;
              engine.bonusFood = bonusCell;
              engine.bonusSpawnAt = now;
              engine.bonusLifetimeMs = Math.max(
                BONUS_MIN_LIFETIME_MS,
                Math.round(BONUS_LIFETIME_MS * speedRatio),
              );
              spawnRing(
                bonusCell.x,
                bonusCell.y,
                activeTheme.bonusPrimary,
                2.4,
              );
            }
          }
        }

        if (willEatBonus) {
          engine.bonusFood = null;
          spawnParticles(nextX, nextY, activeTheme.bonusPrimary, 34, {
            speed: 7.4,
            size: 4.5,
            confetti: true,
          });
          spawnRing(nextX, nextY, activeTheme.bonusPrimary, 3.8);
          spawnPopup(
            nextX,
            nextY,
            `STAR +${points}!`,
            activeTheme.bonusPrimary,
            1.3,
          );
          engine.shake = Math.max(engine.shake, 6.5);
          engine.flashAlpha = 0.16;
          engine.flashColor = activeTheme.bonusPrimary;
          soundEngine.playBonusEat();
        }

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(willEatBonus ? [15, 20, 20] : 12);
        }

        // Check high score
        const currentModeKey = `${curSettings.speedMode}:${curSettings.wallMode}`;
        if (engine.score > highScoreRef.current) {
          if (!engine.hitNewRecord && highScoreRef.current > 0) {
            engine.hitNewRecord = true;
            setIsNewRecord(true);
            soundEngine.playNewRecord();
            spawnParticles(nextX, nextY, activeTheme.bonusPrimary, 36, {
              speed: 7.5,
              size: 4.2,
              confetti: true,
            });
            spawnPopup(nextX, nextY - 0.5, 'NEW RECORD!', '#fde047', 1.25);
          } else if (highScoreRef.current === 0) {
            engine.hitNewRecord = true;
            setIsNewRecord(true);
          }

          setHighScores((prev) => {
            const updated = { ...prev, [currentModeKey]: engine.score };
            try {
              localStorage.setItem(
                STORAGE_KEYS.HIGH_SCORES,
                JSON.stringify(updated),
              );
            } catch {
              // ignore
            }
            return updated;
          });
        }

        setScore(engine.score);
        setCombo(nextCombo);
        setLength(engine.snake.length);
      }

      return true;
    },
    [spawnParticles, spawnPopup, spawnRing],
  );

  // Advance continuous animations each RAF frame
  const stepFrame = useCallback(
    (now, dtSec) => {
      const engine = engineRef.current;

      // Update game logic ticks while playing
      if (statusRef.current === 'playing') {
        const speedCfg =
          SPEED_MODES[settingsRef.current.speedMode] || SPEED_MODES.classic;
        engine.activePlayMs += dtSec * 1000;
        const playSeconds = engine.activePlayMs / 1000;
        engine.tickDuration = Math.max(
          speedCfg.minMs,
          speedCfg.baseMs -
            engine.foodsEaten * speedCfg.stepMs -
            playSeconds * speedCfg.timeRampMsPerSec,
        );

        let elapsed = now - engine.lastTickAt;
        // Catch up safely without spiral of death after tab switch
        if (elapsed > engine.tickDuration * 3) {
          engine.lastTickAt = now - engine.tickDuration;
          elapsed = engine.tickDuration;
        }
        while (
          elapsed >= engine.tickDuration &&
          statusRef.current === 'playing'
        ) {
          engine.lastTickAt += engine.tickDuration;
          elapsed -= engine.tickDuration;
          const alive = stepTick(now);
          if (!alive) break;
        }
        engine.tickAlpha =
          statusRef.current === 'playing'
            ? Math.min(
                1,
                Math.max(0, (now - engine.lastTickAt) / engine.tickDuration),
              )
            : 1;

        // Update combo decay bar for HUD
        if (engine.lastEatAt > 0 && engine.combo > 1) {
          const remaining = 1 - (now - engine.lastEatAt) / COMBO_WINDOW_MS;
          if (remaining <= 0) {
            engine.combo = 1;
            setCombo(1);
            setComboProgress(0);
          } else {
            setComboProgress(remaining);
          }
        } else if (engine.lastEatAt > 0) {
          const remaining = 1 - (now - engine.lastEatAt) / COMBO_WINDOW_MS;
          setComboProgress(Math.max(0, remaining));
        }
      } else {
        engine.tickAlpha = 1;
      }

      advanceVisualFx(engine, dtSec);
    },
    [stepTick],
  );

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e) => {
      const key = e.key;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)
      ) {
        e.preventDefault();
      }

      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          queueDirection(DIRECTIONS.UP);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          queueDirection(DIRECTIONS.DOWN);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          queueDirection(DIRECTIONS.LEFT);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          queueDirection(DIRECTIONS.RIGHT);
          break;
        case ' ':
          if (
            statusRef.current === 'idle' ||
            statusRef.current === 'gameover'
          ) {
            startGame();
          } else {
            togglePause();
          }
          break;
        case 'p':
        case 'P':
        case 'Escape':
          if (
            statusRef.current === 'playing' ||
            statusRef.current === 'paused'
          ) {
            togglePause();
          }
          break;
        case 'r':
        case 'R':
          startGame();
          break;
        case 'm':
        case 'M':
          setSettings((prev) => ({ ...prev, muted: !prev.muted }));
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDirection, startGame, togglePause]);

  return {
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
  };
}
