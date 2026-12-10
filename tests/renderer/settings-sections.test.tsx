import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Settings } from '@/routes/Settings'
import { Stepper } from '@/routes/Settings/Stepper'
import { ThemeSection } from '@/routes/Settings/ThemeSection'
import type { CssThemes } from '@/hooks/useCssThemes'
import type { CustomCss } from '@/hooks/useCustomCss'
import { ThemeProvider } from '@/themes/ThemeProvider'
import { DEFAULT_SETTINGS, type CssThemesState } from '../../src/shared/types'

// The preload API the sections read on mount; none of these tests looks at it.
beforeEach(() => {
  localStorage.clear()
  ;(window as unknown as { kizami: unknown }).kizami = {
    getUpdateStatus: () => new Promise(() => {}),
    onUpdateChanged: () => () => {},
    aboutInfo: () => new Promise(() => {}),
    openCssThemesFolder: vi.fn(() => Promise.resolve()),
    openCustomCss: vi.fn(() => Promise.resolve())
  }
})

const cssState = (selected: string | null): CssThemesState => ({
  themes: [{ file: 'candy.css', name: 'Candy' }],
  selected,
  css: selected ? 'a{}' : null,
  dir: '/home/u/.config/kizami/themes'
})

function cssThemes(selected: string | null = null): CssThemes {
  return { state: cssState(selected), select: vi.fn(), pending: false }
}

const customCss: CustomCss = {
  state: { enabled: false, css: null, path: '/home/u/.config/kizami/custom.css' },
  setEnabled: vi.fn(),
  pending: false
}

function renderSettings(): void {
  render(
    <ThemeProvider>
      <Settings
        settings={{ ...DEFAULT_SETTINGS }}
        language="en"
        cssThemes={cssThemes()}
        customCss={customCss}
        onUpdate={vi.fn()}
        onClose={vi.fn()}
      />
    </ThemeProvider>
  )
}

describe('Settings sections', () => {
  it('come in the series order: Language, kizami, Appearance, Theme, Update, About', () => {
    renderSettings()
    const order = ['Language', 'Timer', 'Appearance', 'Theme', 'Update', 'About'].map((text) =>
      screen.getByText(text, { selector: 'span, h2, h3' })
    )
    for (let i = 1; i < order.length; i++) {
      const position = order[i - 1].compareDocumentPosition(order[i])
      expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('the appearance toggle sets the preference and marks it', () => {
    localStorage.setItem('kizami.theme', 'gruvbox-dark')
    localStorage.setItem('kizami.appearance', 'dark')
    renderSettings()
    const segment = (name: string): HTMLElement => screen.getByRole('button', { name })
    expect(segment('Dark').getAttribute('aria-pressed')).toBe('true')
    expect(segment('System').getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(segment('System'))
    expect(segment('System').getAttribute('aria-pressed')).toBe('true')
    expect(segment('Dark').getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem('kizami.appearance')).toBe('system')
  })
})

describe('ThemeSection', () => {
  const renderSection = (themes: CssThemes): void => {
    render(
      <ThemeProvider>
        <ThemeSection language="en" cssThemes={themes} />
      </ThemeProvider>
    )
  }
  const cards = (): HTMLElement[] => screen.getAllByRole('button')
  const card = (name: string | RegExp): HTMLElement => screen.getByRole('button', { name })
  const isActive = (el: HTMLElement): boolean => el.className.includes('ring-primary')

  beforeEach(() => {
    localStorage.setItem('kizami.theme', 'gruvbox-dark')
  })

  it('lists the families, then the CSS themes', () => {
    renderSection(cssThemes())
    const names = cards().map((b) => b.textContent)
    expect(names.length).toBeGreaterThan(2)
    expect(names.at(-1)).toContain('Candy')
    expect(names[0]).toContain('Gruvbox')
  })

  it('marks the selected family when no CSS theme is picked', () => {
    renderSection(cssThemes())
    expect(isActive(card('Gruvbox'))).toBe(true)
    expect(cards().filter(isActive)).toHaveLength(1)
  })

  it('marks a picked CSS theme instead of the family under it', () => {
    renderSection(cssThemes('candy.css'))
    expect(isActive(card(/Candy/))).toBe(true)
    expect(isActive(card('Gruvbox'))).toBe(false)
    expect(cards().filter(isActive)).toHaveLength(1)
  })

  it('picking a CSS card selects its file', () => {
    const themes = cssThemes()
    renderSection(themes)
    fireEvent.click(card(/Candy/))
    expect(themes.select).toHaveBeenCalledWith('candy.css')
  })

  it('picking a family drops the CSS theme', () => {
    const themes = cssThemes('candy.css')
    renderSection(themes)
    fireEvent.click(card('Nord'))
    expect(themes.select).toHaveBeenCalledWith(null)
    // The prop still names the file until App's state answers; the family
    // itself switched.
    expect(localStorage.getItem('kizami.theme')).toMatch(/^nord-/)
  })
})

describe('Stepper', () => {
  it('stops at its bounds', () => {
    const onChange = vi.fn()
    const { rerender } = render(<Stepper value={1} min={1} max={3} unit="" onChange={onChange} />)
    const decrease = screen.getByRole('button', { name: 'Decrease' })
    const increase = screen.getByRole('button', { name: 'Increase' })
    expect((decrease as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(increase)
    expect(onChange).toHaveBeenLastCalledWith(2)

    rerender(<Stepper value={3} min={1} max={3} unit="" onChange={onChange} />)
    expect((increase as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(decrease)
    expect(onChange).toHaveBeenLastCalledWith(2)
  })
})
