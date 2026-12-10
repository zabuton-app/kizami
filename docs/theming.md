# Theming Kizami with CSS

Kizami can layer stylesheets over its built-in themes: a **CSS theme**
picked from a folder of theme files, and your own **`custom.css`** on top of
that. This page is the reference for writing either, whether for yourself or
to share.

The layers, from bottom to top:

1. The built-in theme last picked under **Settings → Theme**
2. The CSS theme picked in the same list, where theme files appear after the
   built-in themes under **CSS themes**. Picking a built-in theme again turns
   the CSS theme off
3. `custom.css`, when the **Settings → custom.css** switch is on

At equal specificity a higher layer wins, so `custom.css` can adjust a CSS
theme. In the page they are three `<style>` elements in this order:
`#kizami-theme-vars`, `#kizami-css-theme` and `#kizami-custom-css`.

`<userData>` below is, for example, `~/.config/kizami` on Linux,
`%APPDATA%\kizami` on Windows and `~/Library/Application Support/kizami` on
macOS. **Settings** shows the full path of both the themes folder and
`custom.css`.

## Installing a CSS theme

1. Open **Settings** and press **Open themes folder** in the **CSS themes**
   row. This opens `<userData>/themes/`.
2. Put the theme's `.css` file there (the extension in lower case). It appears
   in the **Theme** list right away.
3. Pick it. Saving the file applies the change right away.

The list shows the name from an `@name` line in the comment at the very top
of the file, or the file name if there is none:

```css
/*
 * @name Candy
 */
```

If the picked file is deleted or renamed, Kizami falls back to the built-in
theme underneath. The pick is remembered, so putting the file back under the
same name applies it again.

## Light and dark

**Settings → Appearance** switches between Light, Dark and System (follow the
computer's setting). The current appearance is on `<html>` as
`data-appearance="light"` or `data-appearance="dark"`, so one theme file can
carry both variants:

```css
html[data-appearance='light'] {
  --c-bg: #fff8ec;
}
html[data-appearance='dark'] {
  --c-bg: #2b2547;
}
```

A theme meant for sharing should set both variants, so the switch in Settings
keeps working.

## Using custom.css

1. Open **Settings** and turn on the switch in the **custom.css** row.
2. Press **Open file**. Kizami creates `<userData>/custom.css` from a
   commented template (an existing file is never overwritten) and opens it in
   your default app.
3. Save the file. Every save applies right away.

## Trust and recovery

A stylesheet can change or hide anything shown in the window, including the
labels of buttons and the settings themselves. Read a shared theme before
applying it, and use themes from sources you trust.

If a stylesheet makes the window unusable:

- For a CSS theme, delete the file in `<userData>/themes/`, or rename it so it
  no longer ends in `.css`. Kizami goes back to the built-in theme.
- For `custom.css`, turn its switch off in Settings, or delete or rename the
  file. Either way it stops applying.

## Public API

A stylesheet can rely on the following. Anything else — Tailwind class names,
the DOM structure, other attributes — may change in any release without
notice.

- The `--c-*` color variables
- `data-appearance` on `<html>`
- The `data-slot` values listed below
- `data-filled` on the filled blocks inside `progress-blocks`
- `data-variant="primary"` and `data-variant="outline"` on the buttons in
  `view-controls` and in `mini-bar`

A change to any of these is called out in the release notes.

## Color variables

Every color in the UI comes from these variables. Override them to recolor
the whole app.

| Variable               | Used for                                   |
| ---------------------- | ------------------------------------------ |
| `--c-bg`               | Window background                          |
| `--c-surface`          | Raised panels and cards                    |
| `--c-overlay`          | Raised fills: chips, row hover             |
| `--c-hover`            | Highlighted item in menus and lists        |
| `--c-border`           | Hairline separators                        |
| `--c-border-strong`    | Form control outlines, meaningful borders  |
| `--c-muted`            | Secondary text and idle icons              |
| `--c-secondary-fg`     | Tertiary text                              |
| `--c-fg`               | Body text                                  |
| `--c-bright-fg`        | Headings and the strongest text            |
| `--c-highlight`        | Highlights                                 |
| `--c-primary`          | Main accent: buttons, switches, the blocks |
| `--c-accent2`          | Second accent                              |
| `--c-secondary-accent` | Third accent                               |
| `--c-info`             | Informational accents                      |
| `--c-success`          | Success                                    |
| `--c-warn`             | Warnings                                   |
| `--c-error`            | Errors and destructive actions             |
| `--c-special`          | Rarely used accent                         |
| `--c-chrome`           | The frame: the title bar and the rail      |

Text drawn on a `--c-primary` fill uses `--c-bg`, so keep the two readable
against each other.

`--c-chrome` is optional, and the built-in themes do not set it: left unset,
it is `--c-surface` with 12% of `--c-fg`. See
[Parts of the UI](#parts-of-the-ui) for what it covers.

## Choosing what to override

The built-in themes declare the variables on `html[data-theme="<id>"]`. The
CSS theme and `custom.css` are applied after them, so a selector of the same
specificity wins. A plain `:root` rule is weaker and loses.

```css
/* Every theme */
html[data-theme] {
  --c-primary: #e06c75;
}

/* Dark themes only, light themes only */
html[data-appearance='dark'] {
  --c-bg: #101014;
}
html[data-appearance='light'] {
  --c-bg: #fbfaf7;
}

/* One built-in theme only (ids look like "gruvbox-dark", "nord-light") */
html[data-theme='gruvbox-dark'] {
  --c-bg: #1d2021;
}
```

Overriding `html[data-theme]` alone makes every theme look the same in both
appearances.

## Parts of the UI

These parts carry a `data-slot` attribute.

| `data-slot`       | Part                                                         |
| ----------------- | ------------------------------------------------------------ |
| `title-bar`       | Title bar across the top                                     |
| `app-rail`        | Side rail                                                    |
| `content-panel`   | The panel holding the current view, beside the rail          |
| `timer-view`      | The pomodoro timer                                           |
| `clock-view`      | The clock                                                    |
| `mini-bar`        | The single-row bar of mini mode, for the timer and the clock |
| `time-display`    | The large time readout (in the views and in the mini bar)    |
| `progress-blocks` | The progress blocks; filled ones carry `data-filled`         |
| `view-controls`   | The buttons under the time, in the window views only         |

The window shows one view at a time, so `timer-view` and `clock-view` are
never both there. Mini mode replaces the whole window with `mini-bar`:
`title-bar`, `app-rail`, `content-panel` and the views are gone, and
`time-display` and `progress-blocks` are inside the bar. The mini bar has no
`view-controls` slot; reach its buttons with
`[data-slot="mini-bar"] [data-variant]`.

To style one form of a part, scope it by the slot around it:

```css
/* The time in the timer and the clock, not in the mini bar */
:is([data-slot='timer-view'], [data-slot='clock-view']) [data-slot='time-display'] {
  border: 3px solid var(--c-fg);
  border-radius: 20px;
}
```

### Buttons

The buttons in `view-controls` and in the mini bar carry
`data-variant="primary"` (filled with `--c-primary`) or
`data-variant="outline"` (outlined):

```css
:is([data-slot='view-controls'], [data-slot='mini-bar']) [data-variant] {
  border-radius: 9999px;
}
:is([data-slot='view-controls'], [data-slot='mini-bar']) [data-variant='outline'] {
  background-color: var(--c-surface);
}
```

Buttons draw their focus ring with `box-shadow`; to add a shadow of your own,
use `filter: drop-shadow(...)` so the focus ring stays visible.

### Progress blocks

Each block is a direct child of `progress-blocks`, and the filled ones carry
`data-filled`:

```css
[data-slot='progress-blocks'] > [data-filled]:nth-child(odd) {
  background-color: var(--c-accent2);
}
```

### The frame

The title bar and the rail are one frame, and the content panel is set into
it with rounded corners. To recolor the frame, set `--c-chrome` rather than
the background of the title bar or the rail: the frame also fills the corners
the panel's rounding leaves, which those backgrounds do not reach.

The window itself is transparent, so that its own corners can be round. Leave
the background of `html` and `body` alone: a theme that paints them fills the
window's corners with square edges.

```css
html[data-appearance] {
  --c-chrome: var(--c-bg);
}
```

To draw a line between the frame and the content, style the panel's border
(`border-color`, `border-width`), not a border on the title bar or the rail.

```css
[data-slot='content-panel'] {
  border-color: var(--c-primary);
}
```

Variables cascade, so redefining them on a part recolors everything inside
it:

```css
[data-slot='mini-bar'] {
  --c-bg: #fcee0a;
  --c-fg: #0a0a14;
  background-color: var(--c-bg);
}
```

The mini bar is a fixed-size window, so a larger font, padding or border in it
can push its content out of view. Radius, colors, `outline` and `filter` are
free to change.

## Contrast

The built-in themes are corrected for contrast before they are applied. A
stylesheet is applied as written, so check it yourself. The built-in themes
aim for these minimum contrast ratios:

| Pair                                                      | Minimum     |
| --------------------------------------------------------- | ----------- |
| `--c-fg` against `--c-bg` and `--c-surface`               | 4.5         |
| `--c-bright-fg` against `--c-bg`                          | 4.5         |
| `--c-muted` against `--c-bg` / `--c-surface`              | 4.5 / 4     |
| `--c-fg` on `--c-overlay`, `--c-bright-fg` on `--c-hover` | 4.5         |
| `--c-primary`, `--c-error`, `--c-info` against `--c-bg`   | 4.5         |
| `--c-accent2` against `--c-bg` (used for icons)           | 3           |
| `--c-border-strong` against `--c-bg` and `--c-surface`    | 3           |
| `--c-border` against `--c-bg` and `--c-surface`           | 1.5         |
| `--c-overlay` against `--c-bg` / `--c-surface`            | 1.25 / 1.15 |
| `--c-hover` against `--c-surface`                         | 1.35        |

The other accents are not corrected; keep any you use as text at 4.5 or
more.

## Fonts and images

Kizami makes no network requests apart from the optional update check. Its
Content Security Policy blocks `@import` and `url()` pointing at other hosts,
so a stylesheet never makes Kizami go online. A stylesheet can use:

- Fonts installed on the system, by name
- Zen Maru Gothic, which Kizami bundles
- Fonts and images embedded as `data:` URIs

```css
@font-face {
  font-family: 'My Font';
  src: url('data:font/woff2;base64,...') format('woff2');
}
html[data-theme] body {
  font-family: 'My Font', sans-serif;
}
```

## Sample themes

[docs/themes/](themes/) holds the Candy themes, the candy-pop look Kizami was
built with, rewritten as CSS themes. Each one uses only the public API above,
so read them as examples or copy one as a starting point:

| File                  | Light variant   | Dark variant  |
| --------------------- | --------------- | ------------- |
| `candy.css`           | Candy           | Night Pudding |
| `strawberry-milk.css` | Strawberry Milk | Night Pudding |
| `melon-soda.css`      | Melon Soda      | Night Pudding |
| `grape-gummy.css`     | Grape Gummy     | Night Pudding |

If you used one of the old built-in candy themes, Kizami copied the matching
file into your themes folder and picked it once, when you first started a
version with CSS themes. A file already there under the same name was kept
as it was.

## Sharing a theme

A theme is a single `.css` file, named by its `@name` line. Share it any way
you like, for example as a gist or in a repository. Kizami does not download
themes by itself.
