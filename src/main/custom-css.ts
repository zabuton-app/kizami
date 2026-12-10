// User stylesheet: <userData>/custom.css, injected by the renderer after the
// theme variables. This module only reads, creates and watches the file; the
// on/off switch lives in the settings store and the wiring in src/main/ipc.ts.
// Kept free of the electron import so the tests can drive it on a temp dir.
import fs from "node:fs";
import path from "node:path";
import { watchDirectory } from "./watch-directory";

export const CUSTOM_CSS_FILE = "custom.css";

export const CUSTOM_CSS_TEMPLATE = `/*
 * Kizami custom CSS
 *
 * Turn this on with the custom.css switch in Settings. Changes apply as soon
 * as you save this file.
 *
 * Full reference (variables, parts, what is safe to rely on across updates):
 * https://github.com/zabuton-app/kizami/blob/main/docs/theming.md
 * (describes the latest release). Sample themes to copy from are in
 * https://github.com/zabuton-app/kizami/tree/main/docs/themes
 *
 * Theme colors are CSS variables named --c-*. The themes declare them on
 * html[data-theme="<id>"], so a plain :root rule loses to them; use one of
 * the selectors below instead. html[data-appearance="dark"|"light"] picks
 * one appearance.
 *
 * Available variables:
 *   --c-bg, --c-surface, --c-overlay, --c-hover, --c-border, --c-border-strong,
 *   --c-muted, --c-secondary-fg,
 *   --c-fg, --c-bright-fg, --c-highlight, --c-error, --c-warn, --c-accent2,
 *   --c-success, --c-info, --c-primary, --c-secondary-accent, --c-special,
 *   --c-chrome (the frame: the title bar, the rail and the corners around
 *   the content; optional)
 *
 * Some parts of the UI carry a data-slot attribute to target (the list in
 * docs/theming.md is the source of truth):
 *   title-bar          title bar across the top
 *   app-rail           side rail
 *   content-panel      the panel holding the current view
 *   timer-view         the pomodoro timer
 *   clock-view         the clock
 *   mini-bar           the single-row bar of mini mode
 *   time-display       the large time readout
 *   progress-blocks    the progress blocks; filled ones carry data-filled
 *   view-controls      the buttons under the time (window views only)
 *
 * Buttons in view-controls and the mini bar carry data-variant="primary"
 * (filled) or data-variant="outline" (outlined). The mini bar has no
 * view-controls slot: reach its buttons with
 * [data-slot="mini-bar"] [data-variant].
 *
 * @import and url() pointing at other hosts are blocked by the app's Content
 * Security Policy, so this file never makes Kizami go online.
 *
 * If something breaks and the settings are hard to reach, delete or rename
 * this file and the app goes back to normal. A broken CSS theme goes the
 * same way: delete or rename its file in the themes folder.
 */

/* Every theme */
/*
html[data-theme] {
  --c-primary: #e06c75;
}
*/

/* Dark themes only (or "light") */
/*
html[data-appearance="dark"] {
  --c-bg: #101014;
}
*/

/* One theme only (the ids are like "gruvbox-dark", "nord-light") */
/*
html[data-theme="gruvbox-dark"] {
  --c-bg: #1d2021;
}
*/

/* The frame: the title bar and the side rail */
/*
html[data-appearance] {
  --c-chrome: #1d2021;
}
*/

/* A part of the UI: the mini bar */
/*
[data-slot="mini-bar"] {
  background-color: var(--c-surface);
}
*/
`;

/** The file contents, or null when it does not exist or cannot be read. */
export function readCustomCss(file: string): string | null {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") {
      console.warn("[customCss] failed to read", file, e);
    }
    return null;
  }
}

/** Write the template unless the file already exists (never overwrites). */
export function ensureCustomCssFile(file: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  try {
    fs.writeFileSync(file, CUSTOM_CSS_TEMPLATE, { flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
  }
}

/**
 * Call `onChange` after the file is created, saved or deleted. Returns a
 * function that stops watching.
 */
export function watchCustomCss(file: string, onChange: () => void): () => void {
  const name = path.basename(file);
  return watchDirectory(
    path.dirname(file),
    (entry) => entry === null || entry === name,
    onChange,
  );
}
