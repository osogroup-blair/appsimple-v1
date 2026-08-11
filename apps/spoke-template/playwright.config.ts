import { defineConfig } from '@playwright/test';

export default defineConfig({
  use: {
    video: 'on',
    contextOptions: {
      recordVideo: {
        dir: 'test-results/videos/'
      }
    }
  }
});
