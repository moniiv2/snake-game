import { useEffect, useRef } from 'react';
import {
  BONUS_LIFETIME_MS,
  DIRECTIONS,
  GRID_SIZE,
} from '../constants/gameConfig';
import {
  buildInterpolatedSnake,
  clamp,
  easeOutBack,
  getThreeStopSnakeColor,
} from '../utils/snakeMath';

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerR);
  ctx.closePath();
}

export function GameCanvas({
  engineRef,
  theme,
  wallMode,
  status,
  stepFrame,
  queueDirection,
  spawnRipple,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sizeRef = useRef({ size: 480, dpr: 1 });
  const pointerAnchorRef = useRef(null);

  const themeRef = useRef(theme);
  const wallModeRef = useRef(wallMode);
  const statusRef = useRef(status);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    wallModeRef.current = wallMode;
  }, [wallMode]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Responsive HiDPI canvas sizing
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const size = Math.max(220, Math.floor(Math.min(rect.width, rect.height)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      sizeRef.current = { size, dpr };
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Main 60fps+ Animation Loop
  useEffect(() => {
    let rafId = 0;
    let prevTime = performance.now();

    const renderFrame = (now) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      stepFrame(now, dtSec);

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { size, dpr } = sizeRef.current;
      const cell = size / GRID_SIZE;
      const engine = engineRef.current;
      const activeTheme = themeRef.current;
      const activeWallMode = wallModeRef.current;
      const activeStatus = statusRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Apply damped screen shake
      ctx.save();
      if (engine.shake > 0) {
        const sx = (Math.random() - 0.5) * engine.shake;
        const sy = (Math.random() - 0.5) * engine.shake;
        ctx.translate(sx, sy);
      }

      // 1. Board Background
      ctx.fillStyle = activeTheme.boardBg;
      ctx.fillRect(0, 0, size, size);

      // Build interpolated snake coordinates
      const points = buildInterpolatedSnake(
        engine.prevSnake,
        engine.snake,
        engine.tickAlpha,
        GRID_SIZE
      );
      const headPt = points[0] || { x: 10, y: 10 };

      // 2. Dynamic Spotlight following Snake Head
      const headPxX = (headPt.x + 0.5) * cell;
      const headPxY = (headPt.y + 0.5) * cell;
      const spotGrad = ctx.createRadialGradient(
        headPxX,
        headPxY,
        cell * 0.5,
        headPxX,
        headPxY,
        size * 0.55
      );
      spotGrad.addColorStop(0, activeTheme.spotlight);
      spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = spotGrad;
      ctx.fillRect(0, 0, size, size);

      // 3. Subtle Grid Lines & Intersection Dots
      ctx.strokeStyle = activeTheme.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < GRID_SIZE; i++) {
        const pos = Math.round(i * cell) + 0.5;
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, size);
        ctx.moveTo(0, pos);
        ctx.lineTo(size, pos);
      }
      ctx.stroke();

      ctx.fillStyle = activeTheme.gridDot;
      for (let gx = 1; gx < GRID_SIZE; gx += 2) {
        for (let gy = 1; gy < GRID_SIZE; gy += 2) {
          ctx.fillRect(gx * cell - 0.75, gy * cell - 0.75, 1.5, 1.5);
        }
      }

      // 4. Ambient Drifting Motes
      for (const m of engine.motes) {
        const pulse = 0.25 + 0.35 * Math.sin(now * 0.002 + m.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse * 0.28})`;
        ctx.beginPath();
        ctx.arc(m.x * cell, m.y * cell, m.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Border Style (Solid Wall Glow vs Animated Portal Dash)
      ctx.save();
      if (activeWallMode === 'wrap') {
        ctx.strokeStyle = activeTheme.portalGlow;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.lineDashOffset = -(now * 0.03);
        ctx.globalAlpha = 0.65;
        ctx.strokeRect(1.5, 1.5, size - 3, size - 3);
      } else {
        ctx.strokeStyle = activeTheme.wallGlow;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.45;
        ctx.strokeRect(1.25, 1.25, size - 2.5, size - 2.5);
      }
      ctx.restore();

      // 6. Regular Food (Elastic Pop-In + Floating + Orbiting Sparkle)
      if (engine.food) {
        const spawnT = clamp((now - engine.foodSpawnAt) / 280, 0, 1);
        const popScale = easeOutBack(spawnT);
        const bob = Math.sin(now * 0.0055) * (cell * 0.065);
        const fx = (engine.food.x + 0.5) * cell;
        const fy = (engine.food.y + 0.5) * cell + bob;
        const baseR = cell * 0.36 * popScale;

        // Aura pulse
        const auraR = baseR * (1.7 + 0.22 * Math.sin(now * 0.007));
        const auraGrad = ctx.createRadialGradient(fx, fy, baseR * 0.2, fx, fy, auraR);
        auraGrad.addColorStop(0, activeTheme.foodGlow);
        auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(fx, fy, auraR, 0, Math.PI * 2);
        ctx.fill();

        // Main glossy orb
        const orbGrad = ctx.createRadialGradient(
          fx - baseR * 0.3,
          fy - baseR * 0.3,
          baseR * 0.1,
          fx,
          fy,
          Math.max(1, baseR)
        );
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.28, activeTheme.foodPrimary);
        orbGrad.addColorStop(1, activeTheme.foodSecondary);

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(fx, fy, Math.max(0.5, baseR), 0, Math.PI * 2);
        ctx.fill();

        // Orbiting micro-spark
        const orbitAngle = now * 0.004;
        const ox = fx + Math.cos(orbitAngle) * baseR * 1.35;
        const oy = fy + Math.sin(orbitAngle) * baseR * 1.35;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(1, cell * 0.065), 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Bonus Star Food (Rotating Star + Countdown Ring)
      if (engine.bonusFood) {
        const age = now - engine.bonusSpawnAt;
        const lifetime = engine.bonusLifetimeMs || BONUS_LIFETIME_MS;
        const lifeRatio = clamp(1 - age / lifetime, 0, 1);
        const spawnT = clamp(age / 320, 0, 1);
        const popScale = easeOutBack(spawnT);
        const blinkUrgency =
          lifeRatio < 0.28 ? 0.6 + 0.4 * Math.sin(now * 0.025) : 1;

        const bx = (engine.bonusFood.x + 0.5) * cell;
        const by = (engine.bonusFood.y + 0.5) * cell + Math.sin(now * 0.006) * cell * 0.06;
        const outerR = cell * 0.44 * popScale;

        ctx.save();
        ctx.globalAlpha = blinkUrgency;

        // Glow
        const bGlow = ctx.createRadialGradient(bx, by, 1, bx, by, outerR * 2.1);
        bGlow.addColorStop(0, activeTheme.bonusGlow);
        bGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath();
        ctx.arc(bx, by, outerR * 2.1, 0, Math.PI * 2);
        ctx.fill();

        // Timer ring around bonus star
        ctx.strokeStyle = activeTheme.bonusPrimary;
        ctx.lineWidth = Math.max(1.8, cell * 0.075);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(
          bx,
          by,
          outerR * 1.28,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * lifeRatio
        );
        ctx.stroke();

        // Spinning star
        ctx.translate(bx, by);
        ctx.rotate(now * 0.0028);
        const starGrad = ctx.createLinearGradient(-outerR, -outerR, outerR, outerR);
        starGrad.addColorStop(0, '#ffffff');
        starGrad.addColorStop(0.4, activeTheme.bonusPrimary);
        starGrad.addColorStop(1, activeTheme.bonusSecondary);
        ctx.fillStyle = starGrad;
        drawStar(ctx, 0, 0, 5, Math.max(1, outerR), Math.max(0.5, outerR * 0.46));
        ctx.fill();
        ctx.restore();
      }

      // 8. Shockwave Rings
      for (const r of engine.rings) {
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = clamp(r.alpha, 0, 1);
        ctx.lineWidth = Math.max(1.5, cell * 0.1);
        ctx.beginPath();
        ctx.arc(r.x * cell, r.y * cell, r.radius * cell, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Smooth Interpolated Snake Body
      const segCount = points.length;
      if (segCount > 0) {
        // Build dense sub-sampled spine points for silky corners
        const samples = [];
        const subSteps = 3;
        const idleBreath =
          activeStatus === 'idle' ? Math.sin(now * 0.004) * 0.04 : 0;

        for (let i = 0; i < segCount; i++) {
          const p = points[i];
          const next = points[i + 1];
          samples.push({ x: p.x, y: p.y, idxRatio: i / Math.max(1, segCount - 1) });

          if (next) {
            const dx = next.x - p.x;
            const dy = next.y - p.y;
            // Only interpolate between adjacent segments (skip across portal jump)
            if (Math.abs(dx) <= 1.5 && Math.abs(dy) <= 1.5) {
              for (let s = 1; s < subSteps; s++) {
                const st = s / subSteps;
                samples.push({
                  x: p.x + dx * st,
                  y: p.y + dy * st,
                  idxRatio: (i + st) / Math.max(1, segCount - 1),
                });
              }
            }
          }
        }

        // Draw soft outer neon underglow along snake
        ctx.save();
        ctx.shadowColor = activeTheme.snakeGlow;
        ctx.shadowBlur = cell * 0.65;

        // Draw from tail -> head so head overlaps cleanly on top
        for (let i = samples.length - 1; i >= 0; i--) {
          const s = samples[i];
          const ratio = s.idxRatio;

          // Tapered tail radius
          const taper = 1 - Math.pow(ratio, 1.8) * 0.48;

          // Digestion bulge wave traveling from head (0) to tail (1)
          let bulge = 0;
          for (const pulse of engine.pulses) {
            const dist = Math.abs(ratio - pulse.progress);
            if (dist < 0.16) {
              bulge += Math.cos((dist / 0.16) * (Math.PI / 2)) * pulse.strength;
            }
          }

          // Subtle slither undulation perpendicular to snake spine
          const slitherAmp =
            activeStatus === 'gameover'
              ? 0
              : Math.sin(now * 0.009 - ratio * 10) * cell * 0.055 * (1 - ratio * 0.4);

          const prevSample = samples[Math.max(0, i - 1)];
          const nextSample = samples[Math.min(samples.length - 1, i + 1)];
          let tx = nextSample.x - prevSample.x;
          let ty = nextSample.y - prevSample.y;
          if (Math.abs(tx) > 2 || Math.abs(ty) > 2) {
            tx = engine.direction.x;
            ty = engine.direction.y;
          }
          const tLen = Math.hypot(tx, ty) || 1;
          const nx = -ty / tLen;
          const ny = tx / tLen;

          const px = (s.x + 0.5) * cell + nx * slitherAmp;
          const py = (s.y + 0.5) * cell + ny * slitherAmp;
          const r = cell * (0.42 * taper + bulge * 0.22 + idleBreath);

          ctx.fillStyle = getThreeStopSnakeColor(activeTheme, ratio);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, r), 0, Math.PI * 2);
          ctx.fill();

          // Glossy dorsal highlight on primary segments
          if (i % subSteps === 0 && ratio < 0.85) {
            ctx.fillStyle = activeTheme.snakeBelly;
            ctx.beginPath();
            ctx.arc(px - r * 0.18, py - r * 0.2, Math.max(1, r * 0.34), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();

        // 10. Expressive Animated Snake Head (Tongue + Tracking Eyes)
        let dirX = engine.direction.x;
        let dirY = engine.direction.y;
        if (points.length >= 2) {
          const dx = points[0].x - points[1].x;
          const dy = points[0].y - points[1].y;
          if (Math.abs(dx) <= 1.5 && Math.abs(dy) <= 1.5 && Math.hypot(dx, dy) > 0.05) {
            const len = Math.hypot(dx, dy);
            dirX = dx / len;
            dirY = dy / len;
          }
        }
        const headAngle = Math.atan2(dirY, dirX);
        const headR = cell * (0.46 + idleBreath);

        ctx.save();
        ctx.translate(headPxX, headPxY);
        ctx.rotate(headAngle);

        // Flickering forked tongue (when alive)
        if (activeStatus !== 'gameover') {
          const targetFood = engine.bonusFood || engine.food;
          const distToFood = targetFood
            ? Math.hypot(targetFood.x - headPt.x, targetFood.y - headPt.y)
            : 10;
          const tongueCycle = (now % 2100) / 2100;
          const activeFlick =
            distToFood < 3.5 || tongueCycle < 0.22
              ? Math.abs(Math.sin(now * 0.025))
              : 0;

          if (activeFlick > 0.08) {
            const tLen = headR * (0.45 + 0.72 * activeFlick);
            const fork = headR * 0.22;
            ctx.strokeStyle = activeTheme.tongueColor;
            ctx.lineWidth = Math.max(1.5, cell * 0.07);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(headR * 0.65, 0);
            ctx.lineTo(headR * 0.65 + tLen, 0);
            ctx.lineTo(headR * 0.65 + tLen + fork, -fork * 0.85);
            ctx.moveTo(headR * 0.65 + tLen, 0);
            ctx.lineTo(headR * 0.65 + tLen + fork, fork * 0.85);
            ctx.stroke();
          }
        }

        // Head base oval for a slightly tapered serpent snout
        ctx.fillStyle = activeTheme.snakeHead;
        ctx.beginPath();
        ctx.ellipse(headR * 0.08, 0, headR * 1.08, headR * 0.94, 0, 0, Math.PI * 2);
        ctx.fill();

        // Eye positions
        const eyeForward = headR * 0.26;
        const eyeSide = headR * 0.46;
        const eyeR = headR * 0.28;

        if (activeStatus === 'gameover') {
          // Dizzy X eyes on crash
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = Math.max(1.8, cell * 0.085);
          ctx.lineCap = 'round';
          for (const side of [-1, 1]) {
            const ex = eyeForward;
            const ey = side * eyeSide;
            const xr = eyeR * 0.75;
            ctx.beginPath();
            ctx.moveTo(ex - xr, ey - xr);
            ctx.lineTo(ex + xr, ey + xr);
            ctx.moveTo(ex + xr, ey - xr);
            ctx.lineTo(ex - xr, ey + xr);
            ctx.stroke();
          }
        } else {
          // Blinking + food-tracking pupils
          const isBlinking = (now % 4200) < 115;
          const targetFood = engine.bonusFood || engine.food;
          let lookX = 1;
          let lookY = 0;
          let nearFood = false;

          if (targetFood) {
            const fx = targetFood.x - headPt.x;
            const fy = targetFood.y - headPt.y;
            const fDist = Math.hypot(fx, fy) || 1;
            nearFood = fDist < 3.8;
            // Transform world vector into head-local space
            const cosA = Math.cos(-headAngle);
            const sinA = Math.sin(-headAngle);
            lookX = (fx * cosA - fy * sinA) / fDist;
            lookY = (fx * sinA + fy * cosA) / fDist;
          }

          for (const side of [-1, 1]) {
            const ex = eyeForward;
            const ey = side * eyeSide;

            if (isBlinking) {
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = Math.max(1.5, cell * 0.075);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(ex, ey - eyeR * 0.75);
              ctx.lineTo(ex, ey + eyeR * 0.75);
              ctx.stroke();
            } else {
              // Sclera
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
              ctx.fill();

              // Pupil tracking food
              const pupilR = eyeR * (nearFood ? 0.62 : 0.52);
              const offsetMax = eyeR * 0.32;
              ctx.fillStyle = '#090d16';
              ctx.beginPath();
              ctx.arc(
                ex + lookX * offsetMax,
                ey + lookY * offsetMax,
                pupilR,
                0,
                Math.PI * 2
              );
              ctx.fill();

              // Catchlight
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(
                ex + lookX * offsetMax - pupilR * 0.3,
                ey + lookY * offsetMax - pupilR * 0.3,
                Math.max(0.8, pupilR * 0.32),
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }
        }

        ctx.restore();
      }

      // 11. Particles & Confetti
      for (const p of engine.particles) {
        ctx.save();
        ctx.globalAlpha = clamp(p.life, 0, 1);
        ctx.fillStyle = p.color;
        ctx.translate(p.x * cell, p.y * cell);
        if (p.confetti) {
          ctx.rotate(p.rotation);
          const w = p.size * 1.4;
          const h = p.size * 0.75;
          ctx.fillRect(-w / 2, -h / 2, w, h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(0.6, p.size * p.life), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 12. Floating Score & Combo Popups
      for (const pop of engine.popups) {
        ctx.save();
        ctx.globalAlpha = clamp(pop.life, 0, 1);
        const fontSize = Math.round(cell * 0.56 * pop.scale);
        ctx.font = `800 ${fontSize}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 6;
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x * cell, pop.y * cell);
        ctx.restore();
      }

      // 13. Touch Swipe Ripples
      for (const rp of engine.ripples) {
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = clamp(rp.alpha, 0, 1);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rp.nx * size, rp.ny * size, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 14. Subtle Screen Flash
      if (engine.flashAlpha > 0) {
        ctx.save();
        ctx.globalAlpha = engine.flashAlpha;
        ctx.fillStyle = engine.flashColor;
        ctx.fillRect(0, 0, size, size);
        ctx.restore();
      }

      ctx.restore(); // end shake transform

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [engineRef, stepFrame]);

  // Low-latency Pointer/Touch Swipe Controls
  const handlePointerDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerAnchorRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
    };
    const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
    spawnRipple(nx, ny, theme.accent);
  };

  const handlePointerMove = (e) => {
    const anchor = pointerAnchorRef.current;
    if (!anchor || anchor.pointerId !== e.pointerId) return;

    const dx = e.clientX - anchor.x;
    const dy = e.clientY - anchor.y;
    const threshold = 20;

    if (Math.hypot(dx, dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      queueDirection(dx > 0 ? DIRECTIONS.RIGHT : DIRECTIONS.LEFT);
    } else {
      queueDirection(dy > 0 ? DIRECTIONS.DOWN : DIRECTIONS.UP);
    }

    // Re-anchor so rapid continuous L-swipes work without lifting finger
    pointerAnchorRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
    };
  };

  const handlePointerUp = () => {
    pointerAnchorRef.current = null;
  };

  return (
    <div ref={containerRef} className="canvas-stage">
      <canvas
        ref={canvasRef}
        className="game-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  );
}
