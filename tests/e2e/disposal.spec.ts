import { expect, test } from "@playwright/test";

// Software WebGL, so renderer.info counts the geometries the GPU holds.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

type Api = {
  startGame: () => void;
  setPaused: (paused: boolean) => void;
  placeAtOffset: (offset: number) => unknown;
  stepSimulation: (steps?: number) => void;
  getRenderStats: () => { geometries: number };
  getState: () => { performance: { archivedSlabs: number } };
};

test("restart disposes the baked windows of archived floors", async ({ page }) => {
  await page.goto("/?debug&test&paused=0&seed=42");
  await page.locator('input[data-debug-key="archivalKeepRecentLevels"]').evaluate((node) => {
    const input = node as HTMLInputElement;
    input.value = "4";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const geometries = () =>
    page.evaluate(() => (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!.getRenderStats().geometries);
  const restart = () => page.evaluate(() => (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!.startGame());

  await restart();
  await expect.poll(geometries).toBeGreaterThan(0);
  const baseline = await geometries();

  // Each floor is drawn, then archived out of the visible stack as the next ones land.
  for (let index = 0; index < 14; index += 1) {
    await page.evaluate(() => {
      const api = (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!;
      api.setPaused(true);
      api.placeAtOffset(0);
      api.stepSimulation(2);
      api.setPaused(false);
    });
    await page.waitForTimeout(50);
  }
  await expect
    .poll(() => page.evaluate(() => (window as Window & { __towerStackerTestApi?: Api }).__towerStackerTestApi!.getState().performance.archivedSlabs))
    .toBeGreaterThan(4);
  const grown = await geometries();
  expect(grown).toBeGreaterThan(baseline + 20);

  await restart();
  await expect.poll(geometries).toBeLessThan(baseline + (grown - baseline) / 4);
});
