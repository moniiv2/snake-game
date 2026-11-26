export function PlayIcon() {
  return <i className='fa-solid fa-play' style={{ fontSize: '18px' }}></i>;
}

export function PauseIcon() {
  return <i className='fa-solid fa-pause' style={{ fontSize: '18px' }}></i>;
}

export function RestartIcon() {
  return <i class='fa-solid fa-rotate-right' style={{ fontSize: '16px' }}></i>;
}

export function TrophyIcon() {
  return (
    <i class='fa-solid fa-award' style={{ fontSize: '12px', margin: '0' }}></i>
  );
}

export function VolumeIcon({ muted }) {
  if (muted) {
    return (
      <i class='fa-solid fa-volume-xmark' style={{ fontSize: '16px' }}></i>
    );
  }
  return <i class='fa-solid fa-volume' style={{ fontSize: '16px' }}></i>;
}

export function GamepadIcon() {
  return <i class='fa-solid fa-gamepad' style={{ fontSize: '18px' }}></i>;
}

export function SlidersIcon() {
  return <i class='fa-solid fa-sliders' style={{ fontSize: '16px' }}></i>;
}

export function ArrowIcon({ dir = 'up', size = 22 }) {
  const rotation =
    {
      up: 0,
      right: 90,
      down: 180,
      left: 270,
    }[dir] || 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2.6'
      strokeLinecap='round'
      strokeLinejoin='round'
      style={{ transform: `rotate(${rotation}deg)` }}
      aria-hidden='true'
    >
      <path d='m18 15-6-6-6 6' />
    </svg>
  );
}
