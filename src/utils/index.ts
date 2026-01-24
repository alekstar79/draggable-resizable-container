/**
 * Utility exports for Container Manager library
 */

export { NotificationSystem, defaultNotificationSystem } from './Notifications'
export { ContainerInitializer } from './ContainerInitializer'
export { ContentCreator } from './ContentCreator'
export { StatsManager } from './StatsManager'

export type { LoaderMetrics, TemplateConfig, TemplateSource } from './TemplateLoader'
export {
  TemplateCache,
  TemplateLoader,
  TemplateRegistry,
  createDemoLoader,
  createLibraryLoader,
  getTemplateLoader,
  initializeTemplateSystem
} from './TemplateLoader'

export type {
  IBoundaryTracker,
  IEdgeController,
  Edge,
  Event,
  EdgeZoneInfo,
  SourceEdgeInfo
} from './BoundaryTracker'

export {
  EventEmitter,
  InternalBoundaryTracker,
  EdgeController,
  createTracker
} from './BoundaryTracker'

export type { StateInterface } from './helpers'
export { getViewportDimensions, isInViewport, getState } from './helpers'
