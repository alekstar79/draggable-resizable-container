// src/test/utils.test.ts

import { describe, it, expect, vi } from 'vitest'
import { EventEmitter } from '../utils'
import { State, getViewportDimensions } from '../utils/helpers'

describe('EventEmitter', () => {
  it('should call a listener when an event is emitted', () => {
    const emitter = new EventEmitter<{ test: string }>()
    const listener = vi.fn()
    emitter.on('test', listener)
    emitter.emit('test', 'hello')
    expect(listener).toHaveBeenCalledWith('hello')
  })

  it('should not call a listener after it has been removed', () => {
    const emitter = new EventEmitter<{ test: string }>()
    const listener = vi.fn()
    emitter.on('test', listener)
    emitter.off?.('test', listener)
    emitter.emit('test', 'hello')
    expect(listener).not.toHaveBeenCalled()
  })

  it('should handle multiple listeners for the same event', () => {
    const emitter = new EventEmitter<{ test: string }>()
    const listener1 = vi.fn()
    const listener2 = vi.fn()
    emitter.on('test', listener1)
    emitter.on('test', listener2)
    emitter.emit('test', 'hello')
    expect(listener1).toHaveBeenCalledWith('hello')
    expect(listener2).toHaveBeenCalledWith('hello')
  })

  it('should destroy all listeners', () => {
    const emitter = new EventEmitter<{ test: string }>()
    const listener = vi.fn()
    emitter.on('test', listener)
    emitter.destroy?.()
    emitter.emit('test', 'hello')
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('State (z-index manager)', () => {
  it('should push a new UID and increase the z-index', () => {
    const state = new State()
    state.push('uid1')
    expect(state.zIndex('uid1')).toBe('1000')
    state.push('uid2')
    expect(state.zIndex('uid2')).toBe('1001')
  })

  it('should not add duplicate UIDs', () => {
    const state = new State()
    state.push('uid1')
    state.push('uid1')
    state.push('uid2')
    expect(state.zIndex('uid1')).toBe('1000')
    expect(state.zIndex('uid2')).toBe('1001')
  })

  it('should remove a UID', () => {
    const state = new State()
    state.push('uid1')
    state.push('uid2')
    state.remove('uid1')
    expect(state.zIndex('uid2')).toBe('1000')
  })

  it('should sort a UID to the top', () => {
    const state = new State()
    state.push('uid1')
    state.push('uid2')
    state.push('uid3')
    state.sort('uid1')
    expect(state.zIndex('uid2')).toBe('1000')
    expect(state.zIndex('uid3')).toBe('1001')
    expect(state.zIndex('uid1')).toBe('1002')
  })
})

describe('getViewportDimensions', () => {
  it('should return the window dimensions', () => {
    // Dimensions are set in setup.ts
    const dimensions = getViewportDimensions()
    expect(dimensions.width).toBe(1024)
    expect(dimensions.height).toBe(768)
  })
})
