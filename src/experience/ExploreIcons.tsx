import type { ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className="icon" viewBox="0 0 20 20" aria-hidden="true">
    {children}
  </svg>
);

export const ArrowIcon = ({ turn }: { turn: number }) => (
  <Icon>
    <path d="M10 16V4.5M5 9l5-5 5 5" transform={`rotate(${turn} 10 10)`} />
  </Icon>
);
export const MinusIcon = () => (
  <Icon>
    <path d="M4.5 10h11" />
  </Icon>
);
export const PlusIcon = () => (
  <Icon>
    <path d="M4.5 10h11M10 4.5v11" />
  </Icon>
);
export const ResetIcon = () => (
  <Icon>
    <path d="M4.6 12.2a5.8 5.8 0 1 0 .7-5M4.4 3.6v4h4" />
  </Icon>
);

/** A body with two panels, like the spacecraft that stand for jobs. */
export const SatelliteIcon = () => (
  <Icon>
    <path d="M8 7.5h4v5H8zM1.5 8h4.5v4H1.5zM14 8h4.5v4H14zM6 10h2M12 10h2M10 7.5V4.8" />
  </Icon>
);

/** The star with two orbits. */
export const SystemIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="2.2" fill="currentColor" stroke="none" />
    <circle cx="10" cy="10" r="5" />
    <circle cx="10" cy="10" r="8.2" />
  </Icon>
);

/** Shown instead of the swipe on devices with a pointer: a wheel rolling up. */
export const MouseCue = () => (
  <svg className="cue-mouse" viewBox="0 0 26 40" aria-hidden="true">
    <rect x="1.5" y="1.5" width="23" height="37" rx="11.5" />
    <path className="cue-wheel" d="M13 10v5" />
  </svg>
);

/** Arrows rising in the direction to swipe. */
export const SwipeCue = () => (
  <svg className="cue-swipe" viewBox="0 0 26 40" aria-hidden="true">
    {[30, 21, 12].map((y) => (
      <path key={y} d={`M5 ${y}l8-8 8 8`} />
    ))}
  </svg>
);
