// Drives the CSS theme layers end to end against the built app: the public
// data-slot hooks, the cascade order base16 -> CSS theme -> custom.css, the
// live reload of a theme file, the fallback when the picked file goes away,
// and the one-time move of a candy-theme user to the bundled Candy file.
// Everything is read back from the real cascade (computed --c-* values) and
// the real profile on disk, because a unit test can show a <style> element's
// text but not that its rules beat the theme's html[data-theme] block.
// See tools/ui-checks/README.md for usage.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { NO_DISPLAY_HINT, launchApp, repoRoot, sleep } from '../demo-capture/lib.mjs'

/** Every data-slot docs/theming.md documents, and where each one shows up. */
const WINDOW_SLOTS = ['title-bar', 'app-rail', 'content-panel']
const TIMER_SLOTS = ['timer-view', 'time-display', 'progress-blocks', 'view-controls']
const CLOCK_SLOTS = ['clock-view', 'time-display', 'progress-blocks', 'view-controls']
const MINI_SLOTS = ['mini-bar', 'time-display', 'progress-blocks']
const ALL_SLOTS = [...new Set([...WINDOW_SLOTS, ...TIMER_SLOTS, ...CLOCK_SLOTS, ...MINI_SLOTS])]

/** Colors no built-in scheme uses, so a match can only come from our files. */
const THEME_BG = '#010203'
const CUSTOM_BG = '#040506'
const SAVED_BG = '#070809'
const RENAMED_BG = '#0a0b0c'

const THEME_FILE = 'ui-check.css'
const THEME_NAME = 'UI check'

/** How long a file change may take to reach the cascade (watch + IPC + render). */
const RELOAD_TIMEOUT_MS = 5000

/** Time for a mode change (mini mode also resizes the window) to settle. */
const TRANSITION_MS = 1500

const POLL_MS = 50

const themeCss = (bg) =>
  `/*\n * @name ${THEME_NAME}\n */\nhtml[data-theme] {\n  --c-bg: ${bg};\n}\n`

const cssVar = (page, name) =>
  page.evaluate(
    (variable) =>
      globalThis.getComputedStyle(document.documentElement).getPropertyValue(variable).trim(),
    name
  )

const rootAttribute = (page, name) =>
  page.evaluate((attribute) => document.documentElement.getAttribute(attribute), name)

const styleText = (page, id) =>
  page.evaluate((styleId) => document.getElementById(styleId)?.textContent ?? null, id)

const updateSettings = (page, patch) =>
  page.evaluate((next) => globalThis.kizami.updateSettings(next), patch)

/** Poll `read` until `accept` holds, or throw with the last value seen. */
async function waitFor(what, read, accept, timeoutMs = RELOAD_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs
  let value
  for (;;) {
    value = await read()
    if (accept(value)) return value
    if (Date.now() > deadline) {
      throw new Error(`${what}: still ${JSON.stringify(value)} after ${timeoutMs}ms`)
    }
    await sleep(POLL_MS)
  }
}

const waitForBg = (page, what, expected) =>
  waitFor(
    what,
    () => cssVar(page, '--c-bg'),
    (value) => value === expected
  )

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

/** How many elements carry each documented slot right now. */
const countSlots = (page) =>
  page.evaluate(
    (slots) =>
      Object.fromEntries(
        slots.map((slot) => [slot, document.querySelectorAll(`[data-slot="${slot}"]`).length])
      ),
    ALL_SLOTS
  )

/** Exactly one of each `present`, none of every other documented slot. */
async function expectSlots(page, where, present) {
  const counts = await countSlots(page)
  for (const slot of ALL_SLOTS) {
    const expected = present.includes(slot) ? 1 : 0
    assert(
      counts[slot] === expected,
      `${where}: [data-slot="${slot}"] appears ${counts[slot]} times, expected ${expected}`
    )
  }
}

const countVariants = (page, scope) =>
  page.evaluate(
    (selector) => ({
      primary: document.querySelectorAll(`${selector} [data-variant="primary"]`).length,
      outline: document.querySelectorAll(`${selector} [data-variant="outline"]`).length
    }),
    scope
  )

async function openSettings(page) {
  await page.click('.rail__settings')
  await page.waitForSelector('[data-slot="modal-panel"]')
}

/**
 * A theme card by its shown name: a built-in family or a CSS theme's @name.
 * Cards are the settings buttons that carry aria-pressed and show the name in
 * a span of its own.
 */
const themeCard = (page, name) =>
  page
    .locator('[data-slot="modal-panel"] button[aria-pressed]')
    .filter({ has: page.locator('span', { hasText: new RegExp(`^${name}$`) }) })

/** Click a theme card once the watch has listed it, and wait for it to show as picked. */
async function pickTheme(page, name) {
  const card = themeCard(page, name)
  await card.waitFor({ timeout: RELOAD_TIMEOUT_MS })
  await card.click()
  await waitFor(
    `the ${name} card showing as picked`,
    () => card.getAttribute('aria-pressed'),
    (value) => value === 'true'
  )
}

const customCssSwitch = (page) => page.locator('button[role="switch"][aria-label="custom.css"]')

async function setCustomCss(page, on) {
  const toggle = customCssSwitch(page)
  await toggle.click()
  await waitFor(
    `the custom.css switch turning ${on ? 'on' : 'off'}`,
    () => toggle.getAttribute('aria-checked'),
    (value) => value === String(on)
  )
}

const readSettingsFile = (profile) =>
  JSON.parse(fs.readFileSync(path.join(profile, 'settings.json'), 'utf8')).settings

/** The dark --c-bg of docs/themes/candy.css, read from the file itself. */
function candyDarkBg() {
  const css = fs.readFileSync(path.join(repoRoot, 'docs/themes/candy.css'), 'utf8')
  const match = /html\[data-appearance='dark'\]\s*\{[^}]*?--c-bg:\s*([^;]+);/.exec(css)
  if (match === null) throw new Error('docs/themes/candy.css declares no dark --c-bg')
  return match[1].trim()
}

// ---- Cases on a fresh profile ---------------------------------------------

async function newInstall({ page, userDataDir }) {
  const settings = await page.evaluate(() => globalThis.kizami.getSettings())
  assert(settings.cssTheme === null, `cssTheme is ${JSON.stringify(settings.cssTheme)}`)
  assert(settings.candyMigration === 'done', `candyMigration is ${settings.candyMigration}`)
  const state = await page.evaluate(() => globalThis.kizami.getCssThemes())
  assert(state.selected === null, `a CSS theme is selected: ${state.selected}`)
  assert(
    !fs.existsSync(path.join(userDataDir, 'themes', 'candy.css')),
    'a new install got candy.css'
  )
  assert((await styleText(page, 'kizami-css-theme')) === '', 'the CSS theme layer is not empty')

  // A new install follows the system's appearance, on the default family.
  const system = await page.evaluate(() =>
    globalThis.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )
  const theme = await rootAttribute(page, 'data-theme')
  assert(theme === `gruvbox-${system}`, `data-theme is ${theme}, expected gruvbox-${system}`)
  const appearance = await rootAttribute(page, 'data-appearance')
  assert(appearance === system, `data-appearance is ${appearance}, expected ${system}`)
  return `data-theme ${theme}, no CSS theme, candyMigration done`
}

async function slots({ page }) {
  await expectSlots(page, 'timer view', [...WINDOW_SLOTS, ...TIMER_SLOTS])
  const timerVariants = await countVariants(page, '[data-slot="view-controls"]')
  assert(
    timerVariants.primary >= 1 && timerVariants.outline >= 1,
    `timer view-controls variants: ${JSON.stringify(timerVariants)}`
  )

  await updateSettings(page, { clockMode: true })
  await page.waitForSelector('[data-slot="clock-view"]')
  await expectSlots(page, 'clock view', [...WINDOW_SLOTS, ...CLOCK_SLOTS])
  const clockVariants = await countVariants(page, '[data-slot="view-controls"]')
  assert(
    clockVariants.outline >= 1,
    `clock view-controls variants: ${JSON.stringify(clockVariants)}`
  )

  await updateSettings(page, { miniMode: true })
  await page.waitForSelector('[data-slot="mini-bar"]')
  await sleep(TRANSITION_MS)
  await expectSlots(page, 'mini clock bar', MINI_SLOTS)

  await updateSettings(page, { clockMode: false })
  await page.waitForSelector('[data-slot="mini-bar"] [data-variant="primary"]')
  await expectSlots(page, 'mini timer bar', MINI_SLOTS)
  const miniVariants = await countVariants(page, '[data-slot="mini-bar"]')
  assert(
    miniVariants.primary >= 1 && miniVariants.outline >= 1,
    `mini bar variants: ${JSON.stringify(miniVariants)}`
  )

  await updateSettings(page, { miniMode: false })
  await page.waitForSelector('[data-slot="timer-view"]')
  await sleep(TRANSITION_MS)
  return `${ALL_SLOTS.length} slots across timer, clock and both mini bars`
}

async function layerOrder({ page, userDataDir }) {
  const order = await page.evaluate(() =>
    [...document.head.querySelectorAll('style[id^="kizami-"]')].map((el) => el.id)
  )
  const expected = ['kizami-theme-vars', 'kizami-css-theme', 'kizami-custom-css']
  assert(JSON.stringify(order) === JSON.stringify(expected), `style order is ${order.join(' > ')}`)

  const base = await cssVar(page, '--c-bg')
  const themesDir = path.join(userDataDir, 'themes')
  fs.mkdirSync(themesDir, { recursive: true })
  fs.writeFileSync(path.join(themesDir, THEME_FILE), themeCss(THEME_BG))

  await openSettings(page)
  // Picked by its @name, so a card listed under the file name fails here.
  await pickTheme(page, THEME_NAME)
  await waitForBg(page, 'the CSS theme over base16', THEME_BG)

  // Same specificity as the theme's rule; custom.css wins by coming later.
  fs.writeFileSync(
    path.join(userDataDir, 'custom.css'),
    `html[data-theme] {\n  --c-bg: ${CUSTOM_BG};\n}\n`
  )
  await setCustomCss(page, true)
  await waitForBg(page, 'custom.css over the CSS theme', CUSTOM_BG)
  await setCustomCss(page, false)
  await waitForBg(page, 'the CSS theme once custom.css is off', THEME_BG)
  return `base16 ${base} < theme ${THEME_BG} < custom.css ${CUSTOM_BG}`
}

async function liveReload({ page, userDataDir }) {
  const file = path.join(userDataDir, 'themes', THEME_FILE)
  fs.writeFileSync(file, themeCss(SAVED_BG))
  await waitForBg(page, 'a rewrite of the theme file', SAVED_BG)

  // How many editors save: write a temp file, then rename it over the original.
  const temp = `${file}.tmp`
  fs.writeFileSync(temp, themeCss(RENAMED_BG))
  fs.renameSync(temp, file)
  await waitForBg(page, 'a rename over the theme file', RENAMED_BG)
  return `rewrite ${SAVED_BG}, rename-over ${RENAMED_BG}`
}

async function missingFile({ page, userDataDir }) {
  const file = path.join(userDataDir, 'themes', THEME_FILE)
  const css = fs.readFileSync(file, 'utf8')
  // The fallback is the base16 scheme still on <html>; its --c-bg is read off
  // the block ThemeProvider injected for it.
  const theme = await rootAttribute(page, 'data-theme')
  const base = await page.evaluate((id) => {
    const text = document.getElementById('kizami-theme-vars')?.textContent ?? ''
    const block = new RegExp(`html\\[data-theme="${id}"\\] \\{([^}]*)\\}`).exec(text)
    const match = block && /--c-bg:\s*([^;]+);/.exec(block[1])
    return match ? match[1].trim() : null
  }, theme)
  assert(base !== null, `no base16 --c-bg for ${theme}`)

  fs.unlinkSync(file)
  await waitForBg(page, 'base16 once the theme file is gone', base)
  assert((await styleText(page, 'kizami-css-theme')) === '', 'the CSS theme layer kept the old CSS')

  // The pick is kept while the file is missing, so putting it back applies it again.
  fs.writeFileSync(file, css)
  await waitForBg(page, 'the theme file put back', RENAMED_BG)
  return `fell back to ${theme} ${base}, came back with the file`
}

// ---- Cases on a seeded profile --------------------------------------------

async function candyMigration({ page, userDataDir }) {
  const expectedBg = candyDarkBg()
  await waitFor(
    'the migration finishing',
    () => page.evaluate(() => globalThis.kizami.getSettings()),
    (settings) => settings.candyMigration === 'done'
  )
  const state = await page.evaluate(() => globalThis.kizami.getCssThemes())
  assert(state.selected === 'candy.css', `selected is ${state.selected}`)

  const installed = path.join(userDataDir, 'themes', 'candy.css')
  assert(fs.existsSync(installed), 'candy.css is not in the themes folder')
  assert(
    fs.readFileSync(installed, 'utf8') ===
      fs.readFileSync(path.join(repoRoot, 'docs/themes/candy.css'), 'utf8'),
    'the installed candy.css differs from docs/themes/candy.css'
  )
  await waitFor(
    'data-appearance',
    () => rootAttribute(page, 'data-appearance'),
    (value) => value === 'dark'
  )
  await waitForBg(page, 'Night Pudding', expectedBg)

  const stored = readSettingsFile(userDataDir)
  assert(stored.candyMigration === 'done', `settings.json has ${stored.candyMigration}`)
  assert(stored.cssTheme === 'candy.css', `settings.json has cssTheme ${stored.cssTheme}`)
  return `candy.css picked, dark (${expectedBg}), candyMigration done`
}

/**
 * The user moves off Candy after the migration; a later start must not move
 * them back. Leaves the profile in a known state for `secondLaunch`.
 */
async function leaveCandy({ page }) {
  await openSettings(page)
  await pickTheme(page, 'Gruvbox')
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  await waitFor(
    'leaving Candy',
    () => page.evaluate(() => globalThis.kizami.getCssThemes()),
    (state) => state.selected === null
  )
  await waitFor(
    'the light appearance',
    () => rootAttribute(page, 'data-appearance'),
    (value) => value === 'light'
  )
}

async function secondLaunch({ page, userDataDir }, before) {
  // Long enough for a migration that wrongly ran again to land.
  await sleep(TRANSITION_MS)
  const after = readSettingsFile(userDataDir)
  assert(
    JSON.stringify(after) === JSON.stringify(before.settings),
    `settings.json changed: ${JSON.stringify(before.settings)} -> ${JSON.stringify(after)}`
  )
  const candy = fs.readFileSync(path.join(userDataDir, 'themes', 'candy.css'), 'utf8')
  assert(candy === before.candy, 'candy.css was rewritten')
  const state = await page.evaluate(() => globalThis.kizami.getCssThemes())
  assert(state.selected === null, `the second launch picked ${state.selected}`)
  const appearance = await rootAttribute(page, 'data-appearance')
  assert(appearance === 'light', `the second launch set data-appearance ${appearance}`)
  return 'settings.json, candy.css, the pick and the appearance all unchanged'
}

// ---- Runner ---------------------------------------------------------------

async function runCase(name, fn, ...args) {
  const startedAt = Date.now()
  try {
    const detail = await fn(...args)
    console.log(`  PASS  ${name.padEnd(16)} ${detail} (${Date.now() - startedAt}ms)`)
    return true
  } catch (error) {
    console.log(`  FAIL  ${name.padEnd(16)} ${error.message}`)
    return false
  }
}

async function main() {
  const unknown = process.argv.slice(2).filter((arg) => arg !== '--verbose')
  if (unknown.length > 0) {
    console.error(`Unknown argument "${unknown[0]}". Usage: [--verbose]`)
    process.exitCode = 1
    return
  }

  const mainScript = path.join(repoRoot, 'out/main/index.js')
  if (!fs.existsSync(mainScript)) {
    console.error(`${mainScript} is missing.`)
    console.error('This check drives the built app, so run `npm run build` first.')
    process.exitCode = 1
    return
  }

  const profiles = []
  const makeProfile = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kizami-css-themes-'))
    profiles.push(dir)
    return dir
  }

  let passed = true
  const record = (ok) => {
    passed &&= ok
    return ok
  }

  try {
    console.log('fresh profile')
    let app
    try {
      app = await launchApp({ userDataDir: makeProfile() })
    } catch (error) {
      console.error(error.message)
      console.error(NO_DISPLAY_HINT)
      process.exitCode = 1
      return
    }
    try {
      record(await runCase('new-install', newInstall, app))
      record(await runCase('slots', slots, app))
      // Each builds on the theme file the one before left in place.
      if (record(await runCase('layer-order', layerOrder, app))) {
        if (record(await runCase('live-reload', liveReload, app))) {
          record(await runCase('missing-file', missingFile, app))
        }
      }
    } finally {
      await app.close()
    }

    console.log('profile seeded with theme "nightPudding" and no candyMigration')
    const seeded = makeProfile()
    fs.writeFileSync(
      path.join(seeded, 'settings.json'),
      JSON.stringify({ settings: { theme: 'nightPudding', language: 'en' } })
    )
    let before = null
    app = await launchApp({ userDataDir: seeded })
    try {
      if (record(await runCase('candy-migration', candyMigration, app))) {
        await leaveCandy(app)
        before = {
          settings: readSettingsFile(seeded),
          candy: fs.readFileSync(path.join(seeded, 'themes', 'candy.css'), 'utf8')
        }
      }
    } finally {
      await app.close()
    }

    if (before !== null) {
      app = await launchApp({ userDataDir: seeded })
      try {
        record(await runCase('second-launch', secondLaunch, app, before))
      } finally {
        await app.close()
      }
    }
  } finally {
    for (const dir of profiles) fs.rmSync(dir, { recursive: true, force: true })
  }

  if (!passed) process.exitCode = 1
}

await main()
