import { cp, mkdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';

const staging = '.target-runtime-notices';
const files = [['LICENSE', 'LICENSE.electron.txt'], ['LICENSES.chromium.html', 'LICENSES.chromium.html']];

// Capture from the actual extracted TARGET archive before electron-builder's
// macOS finalization deletes both root legal files. Never use the host runtime.
export async function afterExtract({ appOutDir, electronPlatformName }) {
  // Non-mac cleanup has already renamed Electron's LICENSE at this stage.
  const sources = files.map(([source, name]) => [
    source === 'LICENSE' && electronPlatformName !== 'darwin' ? name : source, name,
  ]);
  const destination = path.join(appOutDir, staging);
  await rm(destination, { recursive: true, force: true });
  for (const [source] of sources) {
    const file = path.join(appOutDir, source);
    const info = await stat(file);
    if (!info.isFile() || info.size === 0) throw new Error(`Missing target runtime notice: ${file}`);
  }
  await mkdir(destination);
  for (const [source, name] of sources) await cp(path.join(appOutDir, source), path.join(destination, name));
}

export async function afterPack({ appOutDir, electronPlatformName, packager }) {
  const resources = electronPlatformName === 'darwin'
    ? path.join(appOutDir, `${packager.appInfo.productFilename}.app`, 'Contents', 'Resources')
    : path.join(appOutDir, 'resources');
  const destination = path.join(resources, 'third-party-notices');
  await mkdir(destination, { recursive: true });
  for (const [, name] of files) {
    const source = path.join(appOutDir, staging, name);
    const info = await stat(source);
    if (!info.isFile() || info.size === 0) throw new Error(`Missing target runtime notice: ${source}`);
    await cp(source, path.join(destination, name));
  }
  await rm(path.join(appOutDir, staging), { recursive: true });
}
