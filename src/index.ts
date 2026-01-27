// src/index.ts

/**
 * Main library entry point
 * Exports all public API for the container manager library
 */

export type {
  AutoAdjustConfig,
  Boundaries,
  ContainerConfig,
  ContainerManagerInterface,
  ContainerEvent,
  ContainerState,
  DirectionMode,
  Plugin,
  ResizeConfig,
  MovementMode
} from './core/types'

export type { StateInterface, TemplateConfig } from './utils'
export type { SavedContainerState } from './plugins'

export { ContainerManager } from './core/ContainerManager'

export {
  ContainerInitializer,
  ContentCreator,
  TemplateLoader,
  NotificationSystem,
  StatsManager,
  getState,
  getTemplateLoader,
  initializeTemplateSystem
} from './utils'

export {
  LoggingPlugin,
  EdgeDockingPlugin,
  SnappingPlugin,
  StatePersistencePlugin
} from './plugins'

import './styles/base.css'
