import { test, expect } from '@playwright/test';

test.describe('Mixer Functionality', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate directly to mixer route
    await page.goto('http://localhost:58393/mixer');

    // Wait for the application to load
    await page.waitForLoadState('networkidle');

    // Wait for mixer panel to be visible
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });
  });

  test('should display mixer panel with default channels', async ({ page }) => {
    // Wait for mixer panel to load
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Check that mixer panel is visible
    const mixerPanel = page.locator('.mixer-panel');
    await expect(mixerPanel).toBeVisible();

    // Check for channel strips
    const channelStrips = page.locator('.channel-strip');
    const stripCount = await channelStrips.count();

    // Should have at least default channels (kick, snare, hi-hat, perc)
    expect(stripCount).toBeGreaterThanOrEqual(4);

    // Check for specific default channels by their labels
    await expect(page.locator('.channel-label:has-text("Kick")').first()).toBeVisible();
    await expect(page.locator('.channel-label:has-text("Snare")').first()).toBeVisible();
    await expect(page.locator('.channel-label:has-text("Hi-Hat")').first()).toBeVisible();
    await expect(page.locator('.channel-label:has-text("Perc")').first()).toBeVisible();
  });

  test('should have working volume controls', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Find the first volume slider
    const volumeSlider = page.locator('.volume-slider input[matSliderThumb]').first();
    await expect(volumeSlider).toBeVisible();

    // Check initial value using ngModel attribute
    const initialValue = await volumeSlider.evaluate((input: HTMLInputElement) => input.value);
    expect(parseInt(initialValue || '0')).toBeGreaterThanOrEqual(0);

    // Try to change the volume
    await volumeSlider.fill('50');

    // Verify the value changed
    const newValue = await volumeSlider.evaluate((input: HTMLInputElement) => input.value);
    expect(newValue).toBe('50');
  });

  test('should have working mute and solo buttons', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Find mute and solo buttons for the first channel
    const muteButton = page.locator('.mute-btn').first();
    const soloButton = page.locator('.solo-btn').first();

    await expect(muteButton).toBeVisible();
    await expect(soloButton).toBeVisible();

    // Test mute button
    await muteButton.click();
    await expect(muteButton).toHaveClass(/active/);

    // Test solo button
    await soloButton.click();
    await expect(soloButton).toHaveClass(/active/);

    // Unmute to test both buttons working together
    await muteButton.click();
    await expect(muteButton).not.toHaveClass(/active/);
  });

  test('should have working EQ controls', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Find EQ sliders (low, mid, high)
    const lowEqSlider = page.locator('.eq-control').filter({ hasText: 'LO' }).locator('input[matSliderThumb]');
    const midEqSlider = page.locator('.eq-control').filter({ hasText: 'MID' }).locator('input[matSliderThumb]');
    const highEqSlider = page.locator('.eq-control').filter({ hasText: 'HI' }).locator('input[matSliderThumb]');

    await expect(lowEqSlider.first()).toBeVisible();
    await expect(midEqSlider.first()).toBeVisible();
    await expect(highEqSlider.first()).toBeVisible();

    // Test EQ adjustment
    await lowEqSlider.first().fill('3');

    const eqValue = await lowEqSlider.first().evaluate((input: HTMLInputElement) => input.value);
    expect(eqValue).toBe('3');
  });

  test('should display VU meters', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Check for VU meter components
    const vuMeter = page.locator('.vu-meter').first();
    await expect(vuMeter).toBeVisible();

    // Check for level segments
    const levelSegments = page.locator('.level-segment');
    const segmentCount = await levelSegments.count();
    expect(segmentCount).toBeGreaterThan(0);
  });

  test('should have master section with controls', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Check for master section
    const masterSection = page.locator('.master-section');
    await expect(masterSection).toBeVisible();

    // Check for master volume control
    const masterVolumeSlider = page.locator('.master-volume-slider input[matSliderThumb]');
    await expect(masterVolumeSlider).toBeVisible();

    // Check for limiter controls
    const limiterCheckbox = page.locator('.limiter-enable input[type="checkbox"]');
    await expect(limiterCheckbox).toBeVisible();

    // Check for compressor controls
    const compressorCheckbox = page.locator('.compressor-enable input[type="checkbox"]');
    await expect(compressorCheckbox).toBeVisible();

    // Test master volume adjustment
    await masterVolumeSlider.fill('60');

    const masterValue = await masterVolumeSlider.evaluate((input: HTMLInputElement) => input.value);
    expect(masterValue).toBe('60');
  });

  test('should have working master control buttons', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Check for master control buttons
    const clearSolosBtn = page.locator('button:has-text("Clear All Solos")');
    const muteAllBtn = page.locator('button:has-text("Mute All")');
    const unmuteAllBtn = page.locator('button:has-text("Unmute All")');

    await expect(clearSolosBtn).toBeVisible();
    await expect(muteAllBtn).toBeVisible();
    await expect(unmuteAllBtn).toBeVisible();

    // Test mute all functionality
    await muteAllBtn.click();

    // Verify that mute buttons are now active
    const muteButtons = page.locator('.mute-btn');
    const muteButtonCount = await muteButtons.count();

    if (muteButtonCount > 0) {
      // Check that at least one mute button is active
      const activeMuteButtons = page.locator('.mute-btn.active');
      const activeMuteCount = await activeMuteButtons.count();
      expect(activeMuteCount).toBeGreaterThan(0);
    }

    // Test unmute all
    await unmuteAllBtn.click();
  });

  test('should display channel labels correctly', async ({ page }) => {
    await page.waitForSelector('.mixer-panel', { timeout: 10000 });

    // Check that channel name inputs are editable and have correct values
    const channelInputs = page.locator('.channel-name');
    const inputCount = await channelInputs.count();
    expect(inputCount).toBeGreaterThanOrEqual(4);

    // Test that we can edit a channel name
    const firstChannelInput = channelInputs.first();
    await firstChannelInput.click();
    await firstChannelInput.fill('Test Channel');
    await firstChannelInput.blur();

    const updatedValue = await firstChannelInput.evaluate((input: HTMLInputElement) => input.value);
    expect(updatedValue).toBe('Test Channel');
  });
});