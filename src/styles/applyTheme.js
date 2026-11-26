import {
  CANVAS_COLOR,
  DANGER_COLOR,
  DANGER_SOFT,
  FOCUS_COLOR,
  HEADING_COLOR,
  INPUT_BORDER_COLOR,
  LINE_COLOR,
  MUTED_COLOR,
  NEW_COLOR,
  NEW_LINE,
  NEW_SOFT,
  WARNING_COLOR,
  WARNING_SOFT,
  PRIMARY_COLOR,
  PRIMARY_DARK,
  PRIMARY_SOFT,
  PRIMARY_SOFT_LINE,
  SUBTLE_COLOR,
  SUCCESS_COLOR,
  SUCCESS_SOFT,
  SURFACE_COLOR,
  SURFACE_MUTED,
  SURFACE_STRONG,
  TEXT_COLOR,
  TEXT_SECONDARY_COLOR,
} from "../constants/constants";

const tokens = {
  "--color-primary": PRIMARY_COLOR,
  "--color-primary-dark": PRIMARY_DARK,
  "--color-primary-soft": PRIMARY_SOFT,
  "--color-primary-line": PRIMARY_SOFT_LINE,
  "--color-focus": FOCUS_COLOR,
  "--color-heading": HEADING_COLOR,
  "--color-text": TEXT_COLOR,
  "--color-text-2": TEXT_SECONDARY_COLOR,
  "--color-muted": MUTED_COLOR,
  "--color-subtle": SUBTLE_COLOR,
  "--color-danger": DANGER_COLOR,
  "--color-danger-soft": DANGER_SOFT,
  "--color-success": SUCCESS_COLOR,
  "--color-success-soft": SUCCESS_SOFT,
  "--color-border": INPUT_BORDER_COLOR,
  "--color-line": LINE_COLOR,
  "--color-surface": SURFACE_COLOR,
  "--color-surface-2": SURFACE_MUTED,
  "--color-surface-3": SURFACE_STRONG,
  "--color-canvas": CANVAS_COLOR,
  "--color-new": NEW_COLOR,
  "--color-new-soft": NEW_SOFT,
  "--color-new-line": NEW_LINE,
  "--color-warning": WARNING_COLOR,
  "--color-warning-soft": WARNING_SOFT,
};

export function applyTheme() {
  const root = document.documentElement;
  Object.entries(tokens).forEach(([name, value]) => {
    root.style.setProperty(name, value);
  });
}
