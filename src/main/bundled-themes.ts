// The Candy CSS themes kizami ships (docs/themes/), bundled only for the
// one-time move of users who had one of the old built-in candy themes
// (kizami#25). Each old theme maps to the file that carries its look; Night
// Pudding is the dark variant of candy.css. Kept free of the electron import
// so the tests can drive it on a temp dir.
import fs from 'node:fs'
import path from 'node:path'
import { THEME_IDS, type ThemeId } from '../shared/themes'
import candyCss from '../../docs/themes/candy.css?raw'
import grapeGummyCss from '../../docs/themes/grape-gummy.css?raw'
import melonSodaCss from '../../docs/themes/melon-soda.css?raw'
import strawberryMilkCss from '../../docs/themes/strawberry-milk.css?raw'

export interface BundledTheme {
  /** The file name it is installed under in the themes folder. */
  file: string
  css: string
}

const CANDY: BundledTheme = { file: 'candy.css', css: candyCss }

const BUNDLED: Record<ThemeId, BundledTheme> = {
  candy: CANDY,
  nightPudding: CANDY,
  strawberryMilk: { file: 'strawberry-milk.css', css: strawberryMilkCss },
  melonSoda: { file: 'melon-soda.css', css: melonSodaCss },
  grapeGummy: { file: 'grape-gummy.css', css: grapeGummyCss }
}

/** The bundled file for an old candy theme id. Throws for anything else. */
export function bundledTheme(id: unknown): BundledTheme {
  if (typeof id !== 'string' || !(THEME_IDS as readonly string[]).includes(id)) {
    throw new Error('unknown bundled theme')
  }
  return BUNDLED[id as ThemeId]
}

/**
 * Copy the bundled file for `id` into the themes folder and return its file
 * name. A file already there under that name is kept as it is: it may be the
 * user's own edit of it.
 */
export function installBundledTheme(themesDir: string, id: unknown): string {
  const { file, css } = bundledTheme(id)
  fs.mkdirSync(themesDir, { recursive: true })
  try {
    fs.writeFileSync(path.join(themesDir, file), css, { flag: 'wx' })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
  return file
}
