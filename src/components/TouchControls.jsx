import { DIRECTIONS } from '../constants/gameConfig';
import { ArrowIcon } from './Icons';

export function TouchControls({ onDirection }) {
  const trigger = (dir) => (e) => {
    e.preventDefault();
    onDirection(dir);
  };

  return (
    <div className='touch-dpad' aria-label='Directional controls'>
      <div className='dpad-grid'>
        <div />
        <button
          type='button'
          className='dpad-btn'
          onPointerDown={trigger(DIRECTIONS.UP)}
          aria-label='Move Up'
        >
          <ArrowIcon dir='up' size={26} />
        </button>
        <div />

        <button
          type='button'
          className='dpad-btn'
          onPointerDown={trigger(DIRECTIONS.LEFT)}
          aria-label='Move Left'
        >
          <ArrowIcon dir='left' size={26} />
        </button>
        <div className='dpad-center' aria-hidden='true' />
        <button
          type='button'
          className='dpad-btn'
          onPointerDown={trigger(DIRECTIONS.RIGHT)}
          aria-label='Move Right'
        >
          <ArrowIcon dir='right' size={26} />
        </button>

        <div />
        <button
          type='button'
          className='dpad-btn'
          onPointerDown={trigger(DIRECTIONS.DOWN)}
          aria-label='Move Down'
        >
          <ArrowIcon dir='down' size={26} />
        </button>
        <div />
      </div>
    </div>
  );
}
