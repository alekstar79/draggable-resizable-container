import '@alekstar79/draggable-resizable-container/style.css'
import './styles.css'

import { ready } from './ready'

import {
  AutoAdjustConfig,
  Boundaries,
  ContainerManagerInterface,
  ContainerState,
  DirectionMode,
  ResizeConfig,
  MovementMode,
  StateInterface,
} from '@alekstar79/draggable-resizable-container'

import {
  ContainerManager,
  ContentCreator,
  EdgeDockingPlugin,
  StatePersistencePlugin,
  getState
} from '@alekstar79/draggable-resizable-container'

import { extendedMap } from '@alekstar79/utility'

interface ContainerParams {
  x?: number;
  y?: number;
  width: number;
  height: number;
  content: string;
  type: 'string';
  title?: string;
  color?: string;
  description?: string;
  draggingDirection?: DirectionMode;
  useSnapping?: boolean;
  maximized?: boolean;
  boundaries?: Boundaries;
  autoAdjust?: AutoAdjustConfig;
  resize?: ResizeConfig;
  constrainToViewport?: boolean;
  containerId?: string;
  restoreState?: boolean;
  mode?: MovementMode;
}

interface Container {
  manager: ContainerManagerInterface;
  element: HTMLElement;
  type: string;
  hasSnapping: boolean;
  containerId: string;
  storable: boolean;
  maximizeState?: {
    isMaximized: boolean;
    originalState: ContainerState;
  };
}

const containerId = 'string-container'
const contentCreator = new ContentCreator(null)
const state: StateInterface = getState()
const dIcons = extendedMap<DirectionMode, string>({
  all: 'fa-up-down-left-right',
  horizontal: 'fa-left-right',
  vertical: 'fa-up-down'
})
const maximizeStates: Map<string, {
  originalState: ContainerState;
  resizeHandler?: () => void;
}> = new Map()

const containers: Container[] = []

function getConfig(
  options: Partial<ContainerParams> = {}
): Partial<ContainerParams> {
  return {
    containerId,
    type: 'string',
    description: 'String content  container',
    title: 'Simple Container',
    color: '#3b82f6',
    useSnapping: true,
    ...options
  }
}

function getContent(config: any): string {
  return `<div class="content-section">
    <h4>${config.description}</h4>
    <p>This content is defined as a <strong>string</strong> in the JavaScript code.</p>
    <div class="feature-list">
      <div class="feature-item">✅ Easy to implement</div>
      <div class="feature-item">✅ Simple content</div>
      <div class="feature-item">✅ No external files</div>
      <div class="feature-item">✅ With Snapping</div>
    </div>
    <div class="content-info">
      <small>Content type: <strong>String</strong></small>
    </div>
  </div>`
}

function pinIcon(islock = false): string
{
  return `<i class="fa-solid fa-${islock ? 'lock' : 'lock-open'}"></i>`
}

function directionIcon(direction: DirectionMode = 'all'): string
{
  return `<i class="fa-solid ${dIcons.get(direction)}"></i>`
}

function  addMaximizeResizeHandler(container: HTMLElement): void
{
  const handler = () => {
    if (container.dataset.maximized === 'true') {
      container.style.height = `${window.innerHeight}px`
      container.style.width = `${window.innerWidth}px`
    }
  }

  const maximizeState = maximizeStates.get(containerId)
  if (maximizeState) {
    maximizeState.resizeHandler = handler
  }

  window.addEventListener('resize', handler)
}

function removeMaximizeResizeHandler(): void
{
  const maximizeState = maximizeStates.get(containerId)

  if (maximizeState?.resizeHandler) {
    window.removeEventListener('resize', maximizeState.resizeHandler)
    maximizeState.resizeHandler = undefined
  }
}

function toggleResizeHandles(container: HTMLElement, enabled: boolean): void
{
  container.querySelectorAll('.resize-handle')
    .forEach((handle: HTMLElement) => {
      handle.style.pointerEvents = enabled ? 'auto' : 'none'
      handle.style.display = enabled ? 'block' : 'none'
    })
}

function maximizeContainer(
  manager: ContainerManagerInterface,
  container: HTMLElement,
  maximizeButton: HTMLButtonElement
): void {
  const originalState = manager.getState()
  maximizeStates.set(containerId, { originalState })

  container.dataset.maximized = 'true'
  container.style.position = 'fixed'
  container.style.left = '0'
  container.style.top = '0'
  container.style.width = `${window.innerWidth}px`
  container.style.height = `${window.innerHeight}px`
  container.style.zIndex = '10000'

  const icon = maximizeButton.firstElementChild
  if (icon) {
    icon.classList.replace('fa-window-maximize', 'fa-window-restore')
  }

  addMaximizeResizeHandler(container)
  toggleResizeHandles(container, false)
}

function restoreContainer(
  manager: ContainerManagerInterface,
  container: HTMLElement,
  maximizeButton: HTMLButtonElement
): void {
  const maximizeState = maximizeStates.get(containerId)

  if (maximizeState) {
    const { originalState } = maximizeState

    container.dataset.maximized = 'false'
    container.style.position = 'absolute'
    container.style.left = `${originalState.x}px`
    container.style.top = `${originalState.y}px`
    container.style.width = `${originalState.width}px`
    container.style.height = `${originalState.height}px`
    container.style.zIndex = ''

    manager.setState(originalState)
    maximizeStates.delete(containerId)
  }

  const icon = maximizeButton.firstElementChild
  if (icon) {
    icon.classList.replace('fa-window-restore', 'fa-window-maximize')
  }

  removeMaximizeResizeHandler()
  toggleResizeHandles(container, true)
}

function toggleMaximize(
  manager: ContainerManagerInterface,
  container: HTMLElement,
  maximizeButton: HTMLButtonElement
): void {
  container.dataset.maximized === 'true'
    ? restoreContainer(manager, container, maximizeButton)
    : maximizeContainer(manager, container, maximizeButton)
}

function updateContainerDirectionButton(
  container: HTMLElement,
  direction: DirectionMode
): void {
  const directionButton = container.querySelector<HTMLButtonElement>('.direction-btn')
  if (!directionButton) return

  const icon = directionButton.firstElementChild
  if (!icon) return

  ['fa-up-down-left-right', 'fa-left-right', 'fa-up-down']
    .forEach(iconClass => {
      icon.classList.remove(iconClass)
    })

  const newIconClass = dIcons.get(direction)
  if (newIconClass) {
    icon.classList.add(newIconClass)
  }

  directionButton.title = `Movement Direction: ${direction}`
}

function syncContainerControlButtons(
  container: HTMLElement,
  mode: MovementMode,
  direction: DirectionMode
): void {
  const pinButton = container.querySelector<HTMLButtonElement>('.pin-btn')
  if (pinButton) {
    const icon = pinButton.querySelector('i')

    if (icon) {
      icon.classList.toggle('fa-lock', mode === 'pinned')
      icon.classList.toggle('fa-lock-open', mode !== 'pinned')
    }
  }

  updateContainerDirectionButton(container, direction)

  container.setAttribute('data-mode', mode)
}

function setupContainerEvents(
  manager: ContainerManagerInterface,
  container: HTMLElement,
  pinButton: HTMLButtonElement,
  directionButton: HTMLButtonElement,
  maximizeButton: HTMLButtonElement
): void {
  syncContainerControlButtons(container, manager.getMode(), manager.getDirection())

  pinButton
    .addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()

      const newMode: MovementMode = manager.getMode() === 'pinned' ? 'smooth' : 'pinned'
      manager.setMode(newMode)
      syncContainerControlButtons(
        container,
        newMode,
        manager.getDirection()
      )
    })

  directionButton
    .addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()

      const [nextDirection] = dIcons.nextEntries(manager.getDirection())
      manager.setDirection!(nextDirection)

      StatePersistencePlugin.updateContainerState(containerId, {
        draggingDirection: nextDirection
      })

      updateContainerDirectionButton(
        container,
        nextDirection
      )
    })

  maximizeButton
    .addEventListener('click', (e) => {
      e.stopPropagation()
      e.preventDefault()

      toggleMaximize(manager, container, maximizeButton)
    })

  ;[pinButton, directionButton, maximizeButton]
    .forEach(button => {
      button.addEventListener('touchstart', e => e.stopPropagation())
      button.addEventListener('mousedown', e => e.stopPropagation())
    })
}

function createEnhancedDragHandle(title: string): {
  dragHandle: HTMLElement;
  pinButton: HTMLButtonElement;
  directionButton: HTMLButtonElement;
  maximizeButton: HTMLButtonElement;
} {
  const dragHandle = document.createElement('div')
  dragHandle.className = 'drag-handle enhanced-drag-handle'
  dragHandle.setAttribute('data-drag-handle', 'true')

  const handleContent = document.createElement('div')
  handleContent.className = 'handle-content'

  const titleElement = document.createElement('span')
  titleElement.className = 'container-title'
  titleElement.textContent = title

  const modeControls = document.createElement('div')
  modeControls.className = 'mode-controls-container'

  const directionButton = document.createElement('button')
  directionButton.className = 'mode-btn direction-btn'
  directionButton.innerHTML = directionIcon()
  directionButton.title = 'Toggle Direction'
  directionButton.style.backgroundColor = 'transparent'
  modeControls.appendChild(directionButton)

  const maximizeButton = document.createElement('button')
  maximizeButton.className = 'mode-btn maximize-btn'
  maximizeButton.innerHTML = '<i class="fa-regular fa-window-maximize"></i>'
  maximizeButton.title = 'Maximize/Restore Container'
  maximizeButton.style.backgroundColor = 'transparent'
  modeControls.appendChild(maximizeButton)

  const pinButton = document.createElement('button')
  pinButton.className = 'mode-btn pin-btn'
  pinButton.innerHTML = pinIcon()
  pinButton.title = 'Pin/Unpin Container'
  pinButton.style.backgroundColor = 'transparent'
  modeControls.appendChild(pinButton)

  handleContent.appendChild(titleElement)
  handleContent.appendChild(modeControls)
  dragHandle.appendChild(handleContent)

  return {
    dragHandle,
    pinButton,
    directionButton,
    maximizeButton
  }
}

async function createContainer(
  params: Partial<ContainerParams>
): Promise<HTMLElement> {
  params = getConfig(params)

  const content = getContent(params)
  const container = document.createElement('div')

  container.className = 'container advanced-container'
  container.style.position = 'absolute'
  container.style.width = `${params.width}px`
  container.style.height = `${params.height}px`
  container.style.left = `${params.x}px`
  container.style.top = `${params.y}px`
  container.style.borderColor = params.color

  document.body.appendChild(container)

  const {
    dragHandle,
    pinButton,
    directionButton,
    maximizeButton
  } = createEnhancedDragHandle(
    params.title
  )

  container.appendChild(dragHandle)
  await contentCreator.createContent(content, container)
  state.push(containerId)

  container.dataset.containerId = containerId
  container.dataset.title = params.title
  container.dataset.color = params.color
  container.dataset.containerType = params.type
  container.dataset.useSnapping = String(params.useSnapping ?? false)
  container.dataset.maximized = String(params.maximized ?? false)

  const manager = new ContainerManager(container, {
    _uid: containerId,
    mode: 'smooth',
    draggingDirection: params.draggingDirection || 'all',
    resize: {
      enabled: true,
      directions: ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']
    }
  }) as ContainerManagerInterface

  manager.setState({
    x: params.x || 0,
    y: params.y || 0,
    width: params.width,
    height: params.height
  })

  manager.use(new StatePersistencePlugin(), {
    storable: true,
    containerId
  })

  manager.use(new EdgeDockingPlugin(), {
    containerId,
    edgeThreshold: 30,
    visiblePeek: 20
  })

  setupContainerEvents(
    manager,
    container,
    pinButton,
    directionButton,
    maximizeButton
  )

  containers.push({
    containerId,
    element: container,
    hasSnapping: params.useSnapping || false,
    type: params.type,
    storable: true,
    manager
  })

  container.addEventListener('click', () => {
    state.sort(containerId)

    containers.forEach(c => {
      c.element.style.zIndex = state.zIndex(c.containerId)
    })
  })

  return container
}

async function createContainerFromSavedState(
  containerId: string,
  savedState: any
): Promise<void> {
  await createContainer({
    x: savedState.x,
    y: savedState.y,
    title: savedState.title,
    color: savedState.color,
    width: savedState.width,
    height: savedState.height,
    type: savedState.containerType,
    draggingDirection: savedState.draggingDirection,
    useSnapping: savedState.useSnapping,
    resize: savedState.resize,
    mode: savedState.mode
  })

  StatePersistencePlugin.updateContainerState(containerId, {
    closedTimestamp: 0,
    isClosed: false
  })
}

ready().then(async () => {
  window.addEventListener('beforeunload', () => {
    StatePersistencePlugin.saveAllContainers()
  })

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) StatePersistencePlugin.saveAllContainers()
  })

  let resizeTimeout: ReturnType<typeof setTimeout>
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout)

    resizeTimeout = setTimeout(() => {
      StatePersistencePlugin.saveAllContainers()
    }, 250)
  })

  const savedStates = StatePersistencePlugin.getAllContainerStates()
  for (const [id, state] of Object.entries(savedStates)) {
    if (!containers.find(c => c.containerId === id)) {
      await createContainerFromSavedState(id, state)
    }
  }

  if (containers.length > 0) return

  await createContainer({ height: 265, width: 310, x: 405, y: 475 })
})
