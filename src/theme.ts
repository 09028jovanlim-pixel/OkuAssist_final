export const palette = {
  light: {
    bg: '#F7F9FC',
    card: '#FFFFFF',
    text: '#111827',
    sub: '#4B5563',
    primary: '#1D4ED8',
    onPrimary: '#87e6ed',
    border: '#87e6ed',
    ok: '#15803D',
    warn: '#B45309',
    bad: '#B91C1C',
  },
  // High-contrast: black background, yellow/white, always paired with icons + text
  contrast: {
    bg: '#000000',
    card: '#000000',
    text: '#FFFFFF',
    sub: '#FDE047',
    primary: '#FDE047',
    onPrimary: '#000000',
    border: '#FFFFFF',
    ok: '#4ADE80',
    warn: '#FBBF24',
    bad: '#F87171',
  },
};

export type Colors = typeof palette.light;

/** Minimum touch target recommended by WCAG / Material / Apple HIG is 44-48; we go larger. */
export const MIN_TOUCH = 56;
