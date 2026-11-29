import { afterEach, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { build } from 'vite';
// @ts-expect-error Packaging hook is executed directly by electron-builder.
import { afterExtract, afterPack } from '../../scripts/package-notices.mjs';

const temporary: string[] = [];
afterEach(async () => { await Promise.all(temporary.map(dir => rm(dir, { recursive: true, force: true }))); });
async function temp() {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'stack-notices-test-'));
  temporary.push(dir);
  return dir;
}

it('copies every canonical static notice unchanged into the actual Vite output', async () => {
  const outDir = await temp();
  await build({ build: { outDir }, logLevel: 'error' });
  for (const name of await readdir('third-party-notices')) {
    expect(await readFile(path.join(outDir, 'third-party-notices', name)))
      .toEqual(await readFile(path.join('third-party-notices', name)));
  }
});

for (const platform of ['win32', 'darwin', 'linux']) {
  it(`copies both target runtime notices into readable ${platform} resources`, async () => {
    const appOutDir = await temp();
    const license = platform === 'darwin' ? 'LICENSE' : 'LICENSE.electron.txt';
    await writeFile(path.join(appOutDir, license), `target ${platform} Electron MIT`);
    await writeFile(path.join(appOutDir, 'LICENSES.chromium.html'), `target ${platform} Chromium`);
    await afterExtract({ appOutDir, electronPlatformName: platform });
    // electron-builder removes the archive-root files on macOS before afterPack.
    if (platform === 'darwin') {
      await rm(path.join(appOutDir, license));
      await rm(path.join(appOutDir, 'LICENSES.chromium.html'));
    }
    await afterPack({ appOutDir, electronPlatformName: platform, packager: { appInfo: { productFilename: 'Tower Stacker' } } });
    const resources = platform === 'darwin' ? 'Tower Stacker.app/Contents/Resources' : 'resources';
    for (const [source, target] of [[license, 'LICENSE.electron.txt'], ['LICENSES.chromium.html', 'LICENSES.chromium.html']]) {
      expect(await readFile(path.join(appOutDir, resources, 'third-party-notices', target)))
        .toEqual(Buffer.from(`target ${platform} ${source === license ? 'Electron MIT' : 'Chromium'}`));
    }
    await expect(afterPack({ appOutDir, electronPlatformName: platform, packager: { appInfo: { productFilename: 'Tower Stacker' } } })).rejects.toThrow();
    await rm(path.join(appOutDir, 'LICENSES.chromium.html'), { force: true });
    await expect(afterExtract({ appOutDir, electronPlatformName: platform })).rejects.toThrow();
  });
}
