import { defineConfig } from 'cypress';

export default defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    // e2e = hand written tests; integration = tests generated from Chrome DevTools Recorder
    specPattern: ['cypress/e2e/**/*.cy.js', 'cypress/integration/**/*.cy.js'],
    supportFile: 'cypress/support/e2e.js',
    viewportWidth: 1440,
    viewportHeight: 900,
    defaultCommandTimeout: 15000, // the API talks to MongoDB Atlas, give it time
    video: true,
    videoCompression: 32,
    screenshotOnRunFailure: true,
    setupNodeEvents(on) {
      // Headless Electron defaults to a 1280x720 window; make room for the 1440px viewport.
      on('before:browser:launch', (browser, launchOptions) => {
        if (browser.name === 'electron') {
          launchOptions.preferences.width = 1600;
          launchOptions.preferences.height = 1000;
        }
        return launchOptions;
      });
    },
  },
});
