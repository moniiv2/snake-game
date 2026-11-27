import { useRef, useState } from 'react';
import { DIRECTIONS } from '../constants/gameConfig';
import { ArrowIcon } from './Icons';

const DIR_MAP = {
  UP: DIRECTIONS.UP,
  DOWN: DIRECTIONS.DOWN,
  LEFT: DIRECTIONS.LEFT,
  RIGHT: DIRECTIONS.RIGHT,
};

export function TouchControls({ onDirection }) {
  const [pressedDir, setPressedDir] = useState(null);
  const activePointerRef = useRef({ id: null, dir: null });

  const fireDir = (dirName) => {
    const dirObj = DIR_MAP[dirName];
    if (!dirObj) return;
    setPressedDir(dirName);
    activePointerRef.current.dir = dirName;
    onDirection(dirObj);
  };

  const handleGridPointerDown = (e) => {
    const btn = e.target.closest('[data-dir]');
    if (!btn) return;
    e.preventDefault();
    activePointerRef.current.id = e.pointerId;
    fireDir(btn.dataset.dir);
  };

  const handleGridPointerMove = (e) => {
    if (activePointerRef.current.id !== e.pointerId) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const btn = el?.closest?.('[data-dir]');
    if (!btn) return;
    const nextDir = btn.dataset.dir;
    if (nextDir && nextDir !== activePointerRef.current.dir) {
      fireDir(nextDir);
    }
  };

  const clearPointer = (e) => {
    if (
      activePointerRef.current.id === null ||
      activePointerRef.current.id === e.pointerId
    ) {
      activePointerRef.current = { id: null, dir: null };
      setPressedDir(null);
    }
  };

  return (
    <div className='touch-dpad' aria-label='Directional controls'>
      <div
        className='dpad-grid'
        onPointerDown={handleGridPointerDown}
        onPointerMove={handleGridPointerMove}
        onPointerUp={clearPointer}
        onPointerCancel={clearPointer}
        onPointerLeave={clearPointer}
      >
        <div className='dpad-spacer' aria-hidden='true' />
        <button
          type='button'
          data-dir='UP'
          className={`dpad-btn ${pressedDir === 'UP' ? 'is-pressed' : ''}`}
          aria-label='Move Up'
        >
          <ArrowIcon dir='up' size={26} />
        </button>
        <div className='dpad-spacer' aria-hidden='true' />

        <button
          type='button'
          data-dir='LEFT'
          className={`dpad-btn ${pressedDir === 'LEFT' ? 'is-pressed' : ''}`}
          aria-label='Move Left'
        >
          <ArrowIcon dir='left' size={26} />
        </button>
        <div className='dpad-center' aria-hidden='true' />

        <button
          type='button'
          data-dir='RIGHT'
          className={`dpad-btn ${pressedDir === 'RIGHT' ? 'is-pressed' : ''}`}
          aria-label='Move Right'
        >
          <ArrowIcon dir='right' size={26} />
        </button>

        <div className='dpad-spacer' aria-hidden='true' />
        <button
          type='button'
          data-dir='DOWN'
          className={`dpad-btn ${pressedDir === 'DOWN' ? 'is-pressed' : ''}`}
          aria-label='Move Down'
        >
          <ArrowIcon dir='down' size={26} />
        </button>
        <div className='dpad-spacer' aria-hidden='true' />
      </div>
    </div>
  );
}
