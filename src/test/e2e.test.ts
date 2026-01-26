// src/test/e2e.test.ts

import { describe, it, expect, beforeEach } from 'vitest'
import { ContainerManager } from '../core/ContainerManager'
import { ContainerInitializer } from '../utils/ContainerInitializer'
import { SnappingPlugin } from '../plugins/SnappingPlugin'
import { StatePersistencePlugin } from '../plugins/StatePersistencePlugin'
import { EdgeDockingPlugin } from '../plugins/EdgeDockingPlugin'

describe('E2E Simulation: Snapping and Persistence', () => {
  const CONTAINER_ID = 'e2e-snap-persist'

  beforeEach(() => {
    // ... some logic
  })

  it('should drag with snapping and persist the snapped position', () => {
    // 1. Setup container with both plugins
    const containerElement = ContainerInitializer.createContainerElement(200, 150, 10, 10);
    document.body.appendChild(containerElement);
    const manager = new ContainerManager(containerElement, { _uid: CONTAINER_ID });
    manager.use(new SnappingPlugin({ snapStep: 25 }));
    manager.use(new StatePersistencePlugin(), { containerId: CONTAINER_ID, isDemo: true });

    // 2. Simulate drag
    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement;
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 10, bubbles: true }));
    // Move by a non-snap value (deltaX=30, deltaY=60)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 40, clientY: 70, bubbles: true }));
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));

    // 3. Check in-memory state (should be snapped)
    const state = manager.getState();
    expect(state.x).toBe(35); // 10 + round(30/25)*25 = 10 + 25
    expect(state.y).toBe(60); // 10 + round(60/25)*25 = 10 + 50

    // 4. Check persisted state
    const savedState = StatePersistencePlugin.getContainerState(CONTAINER_ID);
    expect(savedState).not.toBeNull();
    expect(savedState?.x).toBe(35);
    expect(savedState?.y).toBe(60);
  });
});

describe('E2E Simulation: Edge Docking', () => {
  let containerElement: HTMLElement;
  let manager: ContainerManager;

  beforeEach(() => {
    containerElement = ContainerInitializer.createContainerElement(200, 150, 500, 500);
    document.body.appendChild(containerElement);
    manager = new ContainerManager(containerElement, { _uid: 'e2e-dock' });
    // Mock viewport size
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 768 });
  });

  it('should dock to the right edge on drag end', () => {
    manager.use(new EdgeDockingPlugin({ edgeThreshold: 50 }));

    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement;

    // Simulate drag start
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 500, clientY: 500, bubbles: true }));

    // Simulate drag move to the right edge
    // Viewport width is 1024, container width is 200. Right edge is at 1024.
    // We move it so its right side is at 1020 (within threshold)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 820, clientY: 500, bubbles: true }));

    // Simulate drag end
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));

    expect(containerElement.classList.contains('edge-docked')).toBe(true);
    expect(containerElement.classList.contains('edge-docked-right')).toBe(true);
  });

  it('should undock on drag start', () => {
    const dockingPlugin = new EdgeDockingPlugin({ edgeThreshold: 50 });
    manager.use(dockingPlugin);

    // Manually dock the container for the test
    // This part of the test might need adjustment if the plugin's internal docking mechanism
    // relies on more than just adding classes. For now, assuming it's sufficient.
    containerElement.classList.add('edge-docked', 'edge-docked-right');
    containerElement.style.position = 'fixed';
    containerElement.style.right = '0px';
    containerElement.style.left = 'auto';

    // Also need to simulate the plugin's internal state for `dockedContainers`
    // This is a hack for testing private state, but necessary if the undock logic depends on it.
    // In a real scenario, the plugin would have public methods for docking/undocking for testing.
    (dockingPlugin as any).dockedContainers.set(containerElement, {
      element: containerElement,
      edge: 'right',
      screenPosition: { x: 0, y: 0 }, // Mocked
      originalPosition: { top: 0, left: 0, width: 0, height: 0, transform: '', position: '' } // Mocked
    });
    (dockingPlugin as any).occupiedEdges.set('right', containerElement);


    const dragHandle = containerElement.querySelector('[data-drag-handle]') as HTMLElement;

    // Simulate drag start
    dragHandle.dispatchEvent(new MouseEvent('mousedown', { clientX: 1000, clientY: 500, bubbles: true }));

    expect((dockingPlugin as any).isContainerDocked(containerElement)).toBe(false);
    expect(containerElement.classList.contains('edge-docked')).toBe(false);
    expect(containerElement.style.position).not.toBe('fixed');

    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  });
});
