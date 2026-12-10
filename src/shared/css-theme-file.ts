/**
 * Whether a stored or requested CSS theme pick is a plain file name inside the
 * themes folder: a `.css` name with no directory part, so it can never resolve
 * outside it. The same rule as meguri's `css_theme_select` input schema; kept
 * free of `node:path` so the shared settings sanitizer can use it anywhere.
 */
export function isCssThemeFileName(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 255 && /^[^/\\]+\.css$/.test(value)
}
