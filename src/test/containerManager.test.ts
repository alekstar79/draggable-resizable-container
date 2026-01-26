// src/test/containerManager.test.ts

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { ContainerManager } from '../core/ContainerManager'
import { ContainerInitializer } from '../utils/ContainerInitializer'
import { ContainerState } from '../core/types'

describe('ContainerManager', () => {
  let containerElement: HTMLElement
  let manager: ContainerManager

  beforeEach(() => {
    vi.useFakeTimers() // Use fake timers for controlling asynchronicity
    containerElement = ContainerInitializer.createContainerElement(200, 150, 10, 20)
    document.body.appendChild(containerElement)
    manager = new ContainerManager(containerElement, { _uid: 'test-container' })
  })

  afterEach(() => {
    vi.restoreAllMocks() // Restore original timers after each test
  })

  it('should initialize with correct state and config', () => {
    const state = manager.getState()
    expect(state.x).toBe(10)
    expect(state.y).toBe(20)
    expect(state.width).toBe(200)
    expect(state.height).toBe(150)
    expect(manager.getMode()).toBe('smooth')
    expect(manager.getDirection()).toBe('all')
  })

  it('should update state correctly', () => {
    const newState: Partial<ContainerState> = { x: 50, y: 60, width: 250, height: 180 }
    manager.setState(newState)
    const updatedState = manager.getState()
    expect(updatedState.x).toBe(50)
    expect(updatedState.y).toBe(60)
    expect(updatedState.width).toBe(250)
    expect(updatedState.height).toBe(180)
    expect(containerElement.style.left).toBe('50px')
    expect(containerElement.style.top).toBe('60px')
    expect(containerElement.style.width).toBe('250px')
    expect(containerElement.style.height).toBe('180px')
  })

  it('should emit stateChange event on state update', async () => {
    const listener = vi.fn()
    manager.on('stateChange', listener)
    manager.setState({ x: 100 })
    vi.runAllTimers() // Advance timers to trigger reactive effects and event emission
    await Promise.resolve() // Ensure all microtasks are processed
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({
      type: 'stateChange',
      state: expect.objectContaining({ x: 100 }),
    }))
  })

  it('should change mode correctly', () => {
    manager.setMode('pinned')
    expect(manager.getMode()).toBe('pinned')
    const listener = vi.fn()
    manager.on('modeChange', listener)
    manager.setMode('smooth')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({
      type: 'modeChange',
      mode: 'smooth',
    }))
  })

  it('should change direction correctly', () => {
    manager.setDirection('horizontal')
    expect(manager.getDirection()).toBe('horizontal')
    const listener = vi.fn()
    manager.onPluginEvent('directionChanged', listener) // directionChanged is a plugin event
    manager.setDirection('vertical')
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({
      direction: 'vertical',
    }))
  })

  it('should constrain to viewport by default if not constrained to parent', async () => {
    // Re-initialize manager with constrainToViewport: true
    manager = new ContainerManager(containerElement, { _uid: 'test-container', constrainToViewport: true })

    const stateChangePromise = manager.waitFor('stateChange')
    manager.setState({ x: 1000, y: 700, width: 300, height: 200 })
    vi.runAllTimers() // Advance timers to trigger reactive effects and event emission
    await Promise.resolve() // Ensure all microtasks are processed
    const event = await stateChangePromise

    expect(event.state.x).toBe(10) // Clamped to right edge
    expect(event.state.y).toBe(20)  // Clamped to bottom edge
  })

  it('should constrain to parent if configured', async () => {
    const parent = document.createElement('div')
    parent.style.width = '500px'
    parent.style.height = '400px'
    parent.style.position = 'relative'
    document.body.appendChild(parent)
    parent.appendChild(containerElement)

    // Re-initialize manager with constrainToParent: true
    manager = new ContainerManager(containerElement, {
      _uid: 'test-container-parent',
      constrainToParent: true,
      constrainToViewport: false, // Disable viewport for this test
    })

    const stateChangePromise = manager.waitFor('stateChange')
    manager.setState({ x: 600, y: 500, width: 100, height: 100 })
    vi.runAllTimers() // Advance timers to trigger reactive effects and event emission
    await Promise.resolve() // Ensure all microtasks are processed
    const event = await stateChangePromise

    expect(event.state.x).toBe(10)
    expect(event.state.y).toBe(20)
  })

  it('should handle drag events', () => {
    const dragStartListener = vi.fn()
    const dragListener = vi.fn()
    const dragEndListener = vi.fn()
    manager.on('dragStart', dragStartListener)
    manager.on('drag', dragListener)
    manager.on('dragEnd', dragEndListener)

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement

    // Simulate drag start
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))
    expect(dragStartListener).toHaveBeenCalledTimes(1)
    expect(manager['isDragging']).toBe(true)

    // Simulate drag move
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 60, clientY: 70, bubbles: true }))
    expect(dragListener).toHaveBeenCalledTimes(1)
    expect(manager.getState().x).toBe(60) // Initial x (10) + deltaX (50)
    expect(manager.getState().y).toBe(70) // Initial y (20) + deltaY (50)

    // Simulate drag end
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    expect(dragEndListener).toHaveBeenCalledTimes(1)
    expect(manager['isDragging']).toBe(false)
  })

  it('should handle resize events', () => {
    const resizeStartListener = vi.fn()
    const resizeListener = vi.fn()
    const resizeEndListener = vi.fn()
    manager.on('resizeStart', resizeStartListener)
    manager.on('resize', resizeListener)
    manager.on('resizeEnd', resizeEndListener)

    const resizeHandle = containerElement.querySelector('.resize-se') as HTMLElement // Assuming 'se' handle exists

    // Simulate resize start
    resizeHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 210, clientY: 170, bubbles: true })) // Initial container 200x150 at 10,20
    expect(resizeStartListener).toHaveBeenCalledTimes(1)
    expect(manager['isResizing']).toBe(true)
    expect(manager['resizeDirection']).toBe('se')

    // Simulate resize move
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 260, clientY: 220, bubbles: true })) // Dragged 50px right, 50px down
    expect(resizeListener).toHaveBeenCalledTimes(1)
    expect(manager.getState().width).toBe(250) // Initial width (200) + deltaX (50)
    expect(manager.getState().height).toBe(200) // Initial height (150) + deltaY (50)

    // Simulate resize end
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
    expect(resizeEndListener).toHaveBeenCalledTimes(1)
    expect(manager['isResizing']).toBe(false)
  })

  it('should destroy correctly', () => {
    const dragStartListener = vi.fn()
    manager.on('dragStart', dragStartListener)
    manager.destroy()

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))
    expect(dragStartListener).not.toHaveBeenCalled()
    expect(document.body.contains(containerElement)).toBe(true) // Element itself is not removed by destroy
  })
})
