// src/index.ts

/**
 * Main library entry point
 * Exports all public API for the container manager library
 */

export type {
  ContainerConfig,
  ContainerManagerInterface,
  Plugin,
  ContainerEvent,
  ContainerState,
  Boundaries,
  MovementMode,
} from './core/types'

export type { StateInterface } from './utils'
export type { TemplateConfig } from './utils/TemplateLoader'

export { ContainerManager } from './core/ContainerManager'

export {
  ContainerInitializer,
  ContentCreator,
  TemplateLoader,
  NotificationSystem,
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
