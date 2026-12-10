// Renderer test setup: the DOM APIs Radix reaches for that happy-dom lacks,
// and unmounting React trees between tests.
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
globalThis.ResizeObserver = ResizeObserverStub

if (!HTMLElement.prototype.scrollTo) HTMLElement.prototype.scrollTo = vi.fn()
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = vi.fn()
// Radix Select captures the pointer on its trigger.
if (!Element.prototype.hasPointerCapture) Element.prototype.hasPointerCapture = vi.fn(() => false)
if (!Element.prototype.releasePointerCapture) Element.prototype.releasePointerCapture = vi.fn()

afterEach(() => {
  cleanup()
})
