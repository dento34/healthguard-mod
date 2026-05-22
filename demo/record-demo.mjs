import { chromium } from 'playwright';
import { mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(root, 'output');
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  args: ['--window-size=1440,900'],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: {
    dir: outputDir,
    size: { width: 1440, height: 900 },
  },
});

const page = await context.newPage();
await page.goto(pathToFileURL(path.join(root, 'healthguard-demo.html')).href);
await page.waitForTimeout(1200);

for (let index = 0; index < 4; index += 1) {
  await page.evaluate((caseIndex) => {
    window.healthguardDemo.selectCase(caseIndex);
    window.healthguardDemo.escalate();
  }, index);
  await page.waitForTimeout(3600);
}

await page.evaluate(() => window.healthguardDemo.selectCase(0));
await page.waitForTimeout(1000);

await context.close();
await browser.close();

const files = await readdir(outputDir);
const webmFiles = await Promise.all(
  files
    .filter((file) => file.endsWith('.webm'))
    .map(async (file) => {
      const fullPath = path.join(outputDir, file);
      return { fullPath, mtimeMs: (await stat(fullPath)).mtimeMs };
    })
);

webmFiles.sort((a, b) => b.mtimeMs - a.mtimeMs);
console.log(webmFiles[0]?.fullPath ?? '');
