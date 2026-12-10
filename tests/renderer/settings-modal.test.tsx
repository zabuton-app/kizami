import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsModal } from '@/routes/Settings/SettingsModal'
import { Settings } from '@/routes/Settings'
import type { CssThemes } from '@/hooks/useCssThemes'
import type { CustomCss } from '@/hooks/useCustomCss'
import { ThemeProvider } from '@/themes/ThemeProvider'
import { DEFAULT_SETTINGS } from '../../src/shared/types'

// The sections read the preload on mount; the frame is what these tests are
// about, so the reads never answer.
beforeEach(() => {
  ;(window as unknown as { kizami: unknown }).kizami = {
    getUpdateStatus: () => new Promise(() => {}),
    onUpdateChanged: () => () => {},
    aboutInfo: () => new Promise(() => {})
  }
})

function renderModal(): { onClose: ReturnType<typeof vi.fn> } {
  const onClose = vi.fn()
  render(
    <SettingsModal onClose={onClose}>
      <button type="button">inside</button>
    </SettingsModal>
  )
  return { onClose }
}

describe('SettingsModal', () => {
  it('closes on Esc', () => {
    const { onClose } = renderModal()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('stays open on an Esc a layer above already handled', () => {
    const { onClose } = renderModal()
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    event.preventDefault()
    window.dispatchEvent(event)
    expect(onClose).not.toHaveBeenCalled()
  })

  it('closes on a backdrop click', () => {
    const { onClose } = renderModal()
    const panel = screen.getByRole('dialog')
    fireEvent.click(panel.parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('stays open on a click inside the panel', () => {
    const { onClose } = renderModal()
    fireEvent.click(screen.getByRole('dialog'))
    fireEvent.click(screen.getByText('inside'))
    expect(onClose).not.toHaveBeenCalled()
  })

  it('moves focus inside the panel on mount', () => {
    renderModal()
    const panel = screen.getByRole('dialog')
    expect(panel.contains(document.activeElement)).toBe(true)
  })
})

describe('Settings', () => {
  it('closes from the X button, titled "Close (Esc)"', () => {
    const onClose = vi.fn()
    render(
      <ThemeProvider>
        <Settings
          settings={{ ...DEFAULT_SETTINGS }}
          language="en"
          cssThemes={{ select: vi.fn() } as unknown as CssThemes}
          customCss={{ setEnabled: vi.fn() } as unknown as CustomCss}
          onUpdate={vi.fn()}
          onClose={onClose}
        />
      </ThemeProvider>
    )
    const close = screen.getByTitle('Close (Esc)')
    fireEvent.click(close)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
