import { chromium } from 'playwright';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(root, 'output', 'narrated');
const htmlPath = path.join(root, 'narrated-demo.html');
const finalPath = path.join(root, 'output', 'healthguard-youtube-multilingual-demo.mp4');
const srtPath = path.join(root, 'output', 'healthguard-youtube-multilingual-demo.srt');

const scenes = [
  {
    id: 'intro',
    voice:
      'HealthGuard helps Reddit moderators catch crisis, drug-safety, and medical-risk posts across languages before they disappear in a busy queue.',
  },
  {
    id: 'workflow',
    voice:
      'It combines local triage, drug-risk checks, and optional semantic AI, then sends high-confidence cases to human moderators with evidence.',
  },
  {
    id: 'english',
    voice:
      'Scenario one is English: a longer self-harm implication with goodbye language. HealthGuard escalates the post without waiting for an explicit keyword.',
  },
  {
    id: 'spanish',
    voice:
      'Scenario two is Spanish: illegal drug encouragement. Moderators see the risk category, language context, and a redacted evidence summary.',
  },
  {
    id: 'turkish',
    voice:
      'Scenario three is Turkish: dangerous Ozempic dosing advice. HealthGuard flags the medical misinformation while hiding exact harmful instructions in the demo.',
  },
  {
    id: 'german',
    voice:
      'Scenario four is German: possible acute medical emergency. HealthGuard prioritizes symptoms like chest pressure and breathing difficulty for fast review.',
  },
  {
    id: 'action',
    voice:
      'For every scenario, moderators get one-click actions: report to mod queue, notify modmail, and open the right response playbook.',
  },
  {
    id: 'close',
    voice:
      'The result is faster triage, safer multilingual coverage, and a careful human-in-the-loop process moderators can trust.',
  },
];

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: false,
      ...options,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('close', (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
      } else {
        reject(new Error(`${command} ${args.join(' ')} failed\n${stdout}\n${stderr}`));
      }
    });
  });
}

function formatSrtTime(seconds) {
  const ms = Math.round(seconds * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const milli = ms % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(milli).padStart(3, '0')}`;
}

function escapeForPowerShellSingleQuoted(text) {
  return text.replaceAll("'", "''");
}

async function synthesizeVoice(text, wavPath) {
  const textPath = `${wavPath}.txt`;
  const scriptPath = `${wavPath}.ps1`;
  await writeFile(textPath, text, 'utf8');
  await writeFile(
    scriptPath,
    `\ufeff${[
      'Add-Type -AssemblyName System.Speech',
      '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer',
      "$s.SelectVoice('Microsoft Zira Desktop')",
      '$s.Rate = -1',
      '$s.Volume = 100',
      `$text = Get-Content -LiteralPath '${escapeForPowerShellSingleQuoted(textPath)}' -Raw`,
      `$s.SetOutputToWaveFile('${escapeForPowerShellSingleQuoted(wavPath)}')`,
      '$s.Speak($text)',
      '$s.Dispose()',
    ].join('\n')}`,
    'utf8'
  );
  await run('powershell.exe', [
    '-NoProfile',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    scriptPath,
  ]);
}

async function getDuration(mediaPath) {
  const { stdout } = await run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    mediaPath,
  ]);
  return Number.parseFloat(stdout.trim());
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--window-size=1440,900'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const srtEntries = [];
let timelineCursor = 0;
const segmentPaths = [];

for (const [index, scene] of scenes.entries()) {
  const imagePath = path.join(outputDir, `${String(index + 1).padStart(2, '0')}-${scene.id}.png`);
  const wavPath = path.join(outputDir, `${String(index + 1).padStart(2, '0')}-${scene.id}.wav`);
  const segmentPath = path.join(outputDir, `${String(index + 1).padStart(2, '0')}-${scene.id}.mp4`);

  const url = `${pathToFileURL(htmlPath).href}?scene=${scene.id}`;
  await page.goto(url);
  await page.screenshot({ path: imagePath });

  await synthesizeVoice(scene.voice, wavPath);
  const duration = (await getDuration(wavPath)) + 0.35;

  await run('ffmpeg', [
    '-y',
    '-loop',
    '1',
    '-i',
    imagePath,
    '-i',
    wavPath,
    '-t',
    duration.toFixed(3),
    '-af',
    'apad',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-shortest',
    segmentPath,
  ]);

  segmentPaths.push(segmentPath);
  srtEntries.push({
    index: index + 1,
    start: timelineCursor,
    end: timelineCursor + duration,
    text: scene.voice,
  });
  timelineCursor += duration;
}

await browser.close();

const concatPath = path.join(outputDir, 'concat.txt');
await writeFile(
  concatPath,
  segmentPaths.map((segmentPath) => `file '${segmentPath.replaceAll("'", "'\\''")}'`).join('\n'),
  'utf8'
);

await run('ffmpeg', [
  '-y',
  '-f',
  'concat',
  '-safe',
  '0',
  '-i',
  concatPath,
  '-c',
  'copy',
  '-movflags',
  '+faststart',
  finalPath,
]);

await writeFile(
  srtPath,
  srtEntries
    .map(
      (entry) =>
        `${entry.index}\n${formatSrtTime(entry.start)} --> ${formatSrtTime(entry.end)}\n${entry.text}\n`
    )
    .join('\n'),
  'utf8'
);

const finalStats = await stat(finalPath);
const finalDuration = await getDuration(finalPath);
const files = await readdir(outputDir);

console.log(JSON.stringify({ finalPath, srtPath, finalDuration, finalSize: finalStats.size, files }, null, 2));
