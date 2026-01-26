// src/test/setup.ts

import { afterEach, beforeEach, vi } from 'vitest'

// Extend global scope for JSDOM environment
declare global {
  interface Window {
    // Add any global mocks here if needed
  }
}

// Mock requestAnimationFrame and cancelAnimationFrame for consistent testing
global.cancelAnimationFrame = vi.fn((id) => clearTimeout(id))
global.requestAnimationFrame = vi.fn((cb) => {
  setTimeout(cb, 0)
  return 15 as ReturnType<typeof requestAnimationFrame>
})

// Mock ResizeObserver as it's used in ContainerManager
class MockResizeObserver {
  callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe(target: Element) {
    // Simulate initial observation if needed
    this.callback([{ target, contentRect: { width: 1000, height: 800, x: 0, y: 0, top: 0, bottom: 0, left: 0, right: 0 } as DOMRectReadOnly }] as ResizeObserverEntry[], this)
  }
  unobserve(_target: Element) {}
  disconnect() {}
}
global.ResizeObserver = MockResizeObserver

// Mock localStorage
const localStorageMock = (() => {
  let store: { [key: string]: string } = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => { store[key] = value.toString(); },
    removeItem: (key: string) => { delete store[key]; },
    clear: () => { store = {}; },
    length: 0, // Not strictly necessary for basic tests but good for completeness
    key: (index: number) => Object.keys(store)[index] || null,
  }
})()

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock getComputedStyle
const originalGetComputedStyle = window.getComputedStyle
Object.defineProperty(window, 'getComputedStyle', {
  value: (elt: Element) => {
    const computed = originalGetComputedStyle(elt)
    return {
      // Allow access to other computed properties if needed
      ...computed,

      getPropertyValue: (prop: string) => {
        // Prioritize inline styles for testing
        const htmlElt = elt as HTMLElement
        if (prop === 'width') return htmlElt.style.width || computed.getPropertyValue(prop)
        if (prop === 'height') return htmlElt.style.height || computed.getPropertyValue(prop)
        if (prop === 'left') return htmlElt.style.left || computed.getPropertyValue(prop)
        if (prop === 'top') return htmlElt.style.top || computed.getPropertyValue(prop)
        if (prop === 'transform') return htmlElt.style.transform || computed.getPropertyValue(prop)
        if (prop === 'position') return htmlElt.style.position || computed.getPropertyValue(prop)
        return computed.getPropertyValue(prop)
      }
    }
  }
})

// Mock HTMLElement.getBoundingClientRect
Object.defineProperty(HTMLElement.prototype, 'getBoundingClientRect', {
  value: function() {
    const htmlElt = this as HTMLElement
    const width = parseFloat(htmlElt.style.width) || 0
    const height = parseFloat(htmlElt.style.height) || 0
    const left = parseFloat(htmlElt.style.left) || 0
    const top = parseFloat(htmlElt.style.top) || 0

    return {
      width: width,
      height: height,
      x: left,
      y: top,
      top: top,
      left: left,
      right: left + width,
      bottom: top + height,
      toJSON: () => {},
    }
  }
})

// Mock document.body for appendChild/removeChild
const originalAppendChild = document.body.appendChild
const originalRemoveChild = document.body.removeChild

// @ts-ignore
document.body.appendChild = vi.fn((node: Node) => {
  return originalAppendChild.call(document.body, node)
})

// @ts-ignore
document.body.removeChild = vi.fn((node: Node) => {
  return originalRemoveChild.call(document.body, node)
})


beforeEach(() => {
  // Clear DOM and mocks before each test
  document.body.innerHTML = ''
  localStorageMock.clear()
  vi.clearAllMocks()

  // Set default viewport dimensions for tests
  Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 })
  Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 768 })
})

afterEach(() => {
  // Restore original implementations if necessary
})
