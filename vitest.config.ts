// draggable-resizeable-container/vitest.config.ts

import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: 'src/test/setup.ts',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'src/demo/',
        'src/test/',
        '**/*.d.ts',
        'src/utils/ContentCreator.ts',
        'src/utils/StatsManager.ts',
        'src/utils/TemplateLoader.ts',
      ]
    }
  }
})
