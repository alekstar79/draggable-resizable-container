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

export { ContainerInitializer, TemplateLoader, ContentCreator } from './utils'
export { ContainerManager } from './core/ContainerManager'

import './styles/base.css'
