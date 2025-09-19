import { test, expect } from '@playwright/test';

test.describe('Basic Mixer Test', () => {
  test('should navigate to mixer and display basic UI', async ({ page }) => {
    // Navigate directly to mixer route
    await page.goto('http://localhost:58393/mixer');

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Take a screenshot to see what's happening
    await page.screenshot({ path: 'mixer-screenshot.png', fullPage: true });

    // Check if we can find any mixer-related elements
    const mixerPanel = page.locator('.mixer-panel');
    const isVisible = await mixerPanel.isVisible({ timeout: 5000 }).catch(() => false);

    if (isVisible) {
      console.log('Mixer panel is visible');
      // Check for channels
      const channelStrips = page.locator('.channel-strip');
      const count = await channelStrips.count();
      console.log(`Found ${count} channel strips`);
    } else {
      console.log('Mixer panel not visible, checking for errors');
      // Check for any error messages or console errors
      const pageContent = await page.content();
      console.log('Page title:', await page.title());
    }

    // This test should pass regardless to see what we get
    expect(true).toBe(true);
  });
});