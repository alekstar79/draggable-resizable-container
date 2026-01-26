// src/test/plugins.test.ts

import { describe, it, expect, beforeEach } from 'vitest'
import { ContainerManager } from '../core/ContainerManager'
import { ContainerInitializer } from '../utils/ContainerInitializer'
import { SnappingPlugin } from '../plugins/SnappingPlugin'
import { SavedContainerState, StatePersistencePlugin } from '../plugins/StatePersistencePlugin'
import { ContainerManagerInterface } from '../core/types'

describe('SnappingPlugin', () => {
  let containerElement: HTMLElement
  let manager: ContainerManager

  beforeEach(() => {
    containerElement = ContainerInitializer.createContainerElement(200, 150, 10, 20);
    document.body.appendChild(containerElement)
    manager = new ContainerManager(containerElement, { _uid: 'snap-test' })
  })

  it('should snap movement to the grid', () => {
    manager.use(new SnappingPlugin({ snapStep: 20 }))

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement

    // Simulate drag start
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))

    // Simulate drag move (deltaX=27, deltaY=34)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 37, clientY: 54, bubbles: true }))

    const state = manager.getState()
    // Initial (10, 20) + snapped delta (20, 40)
    expect(state.x).toBe(30) // 10 + round(27/20)*20 = 10 + 20
    expect(state.y).toBe(60) // 20 + round(34/20)*20 = 20 + 40

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  })

  it('should not snap if disabled', () => {
    const snappingPlugin = new SnappingPlugin({ snapStep: 20, enabled: false })
    manager.use(snappingPlugin)

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement

    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 37, clientY: 54, bubbles: true }))

    const state = manager.getState()
    // Initial (10, 20) + raw delta (27, 34)
    expect(state.x).toBe(37)
    expect(state.y).toBe(54)

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  })

  it('should allow dynamically changing snapStep', () => {
    const snappingPlugin = new SnappingPlugin({ snapStep: 10 })
    manager.use(snappingPlugin)
    // Access setSnapStep via manager, as it's added to manager by the plugin
    ;(manager as any).setSnapStep!(50)

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement

    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 37, clientY: 54, bubbles: true }))

    const state = manager.getState()
    // Initial (10, 20) + snapped delta (50, 50)
    expect(state.x).toBe(60) // 10 (initial) + round(27/50)*50 = 10 + 50
    expect(state.y).toBe(70) // 20 (initial) + round(34/50)*50 = 20 + 50

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  })
})

describe('StatePersistencePlugin', () => {
  const CONTAINER_ID = 'persist-test'

  beforeEach(() => {
    localStorage.clear()
    // Re-initialize reactive state after clearing localStorage
    StatePersistencePlugin.initializeReactiveState()
  })

  it('should save container state on drag end', () => {
    const containerElement = ContainerInitializer.createContainerElement(200, 150, 10, 20)
    document.body.appendChild(containerElement)
    const manager = new ContainerManager(containerElement, { _uid: CONTAINER_ID })
    manager.use(new StatePersistencePlugin(), { containerId: CONTAINER_ID, isDemo: true })

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 20, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 60, clientY: 80, bubbles: true }))
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))

    const savedState = StatePersistencePlugin.getContainerState(CONTAINER_ID)
    expect(savedState).not.toBeNull()
    expect(savedState?.x).toBe(60)
    expect(savedState?.y).toBe(80)
  })

  it('should restore container state', () => {
    // 1. Create a mock state and save it using the plugin's static method
    const mockState = { x: 123, y: 456, width: 200, height: 150, zIndex: 1, lastInteraction: Date.now(), mode: 'smooth', draggingDirection: 'all', isMaximized: false, containerType: 'test', isClosed: false, isDemoContainer: true }
    StatePersistencePlugin.updateContainerState(CONTAINER_ID, mockState as SavedContainerState)

    // 2. Retrieve the state using the plugin's static method
    const savedState = StatePersistencePlugin.getContainerState(CONTAINER_ID)

    // 3. Verify the retrieved state
    expect(savedState).not.toBeNull()
    expect(savedState?.x).toBe(123)
    expect(savedState?.y).toBe(456)
  })

  it('should handle closed containers queue', () => {
    const mockManager = {
      getState: () => ({ x: 1, y: 2, width: 100, height: 100, zIndex: 1, lastInteraction: 0 }),
      getMode: () => 'smooth',
      getDirection: () => 'all',
      getContainer: () => ({ dataset: {} })
    } as unknown as ContainerManagerInterface

    // Register as demo containers first
    StatePersistencePlugin.registerDemoContainer('closed-1')
    StatePersistencePlugin.registerDemoContainer('closed-2')

    StatePersistencePlugin.saveContainerStateBeforeClose(mockManager, 'closed-1')
    StatePersistencePlugin.saveContainerStateBeforeClose(mockManager, 'closed-2')

    expect(StatePersistencePlugin.hasClosedContainers()).toBe(true)
    expect(StatePersistencePlugin.getClosedQueue()).toEqual(['closed-1', 'closed-2'])

    const lastClosed = StatePersistencePlugin.popLastClosedContainer()
    expect(lastClosed).toBe('closed-2')
    expect(StatePersistencePlugin.getClosedQueue()).toEqual(['closed-1'])
  })
})
