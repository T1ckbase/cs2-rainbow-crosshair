import { rmSync } from 'node:fs';
import path from 'node:path';

type PaletteFn = (hue: number) => Bun.ColorInput;

// Custom palettes: add or edit entries here.
// The first entry is used as the default palette.
const PALETTES: Record<string, PaletteFn> = {
  hsl: (h) => `hsl(${h} 100% 50%)`,
  oklch: (h) => `oklch(75% 0.1275 ${h})`,
  // random: () => `rgb(${Math.random() * 255} ${Math.random() * 255} ${Math.random() * 255})`,
};

const OUT_BASE = 't1ckbase_rainbow_crosshair';
const OUT_DIR = path.join(import.meta.dir, OUT_BASE);
const PREFIX = 'rainbow_crosshair';

/** All palettes share the same size, so a palette switch keeps the current color index. */
const HUE_STEPS = 360;
/** Conservative chunk size to stay safely under CS2's per-file cfg limit. */
const MAX_ALIASES_PER_FILE = 120;

const SPEED_DELAYS = [60, 38, 24, 15, 10, 6, 4, 3, 2, 1];
const DEFAULT_SPEED = 5;

// CFG Helpers

/** Builds an `alias` command. CFG has no escape for `"`, so a body can contain only one level of quotes. */
function alias(name: string, ...commands: string[]): string {
  const body = commands.join('; ');
  if (body.includes('"')) {
    throw new Error(`Nested quotes are not supported in alias '${name}': ${body}`);
  }
  return body === '' || /[\s;]/.test(body) ? `alias ${name} "${body}"` : `alias ${name} ${body}`;
}

/** Unquoted console message. Do not use `'` or `:`, because the tokenizer splits on them. */
function echo(message: string): string {
  return `echoln [RainbowCrosshair] ${message}`;
}

/** Splits aliases into numbered files under the per-file limit and returns their `exec` commands. */
function chunkAliasFiles(dir: string, aliases: string[]): { files: Record<string, string[]>; execs: string[] } {
  const files: Record<string, string[]> = {};
  const execs: string[] = [];
  for (let i = 0; i * MAX_ALIASES_PER_FILE < aliases.length; i++) {
    const file = `${dir}/${i}`;
    files[file] = aliases.slice(i * MAX_ALIASES_PER_FILE, (i + 1) * MAX_ALIASES_PER_FILE);
    execs.push(`exec ${OUT_BASE}/${file}`);
  }
  return { files, execs };
}

// Colors

const HUD_COLORS: [hue: number, id: number][] = [
  [198, 3],
  [216, 4],
  [289, 5],
  [1, 6],
  [22, 7],
  [60, 8],
  [114, 9],
  [179, 10],
  [317, 11],
  [45, 12],
];

function hudColorId(rgb: [number, number, number]): number {
  const match = Bun.color(rgb, 'hsl')?.match(/hsl\(([^,]+),\s*([^%]+)%/);
  if (!match || Number(match[2]) === 0) return 1;

  const hue = Number(match[1]);
  const distance = (other: number) => {
    const d = Math.abs(hue - other) % 360;
    return Math.min(d, 360 - d);
  };
  return HUD_COLORS.reduce((a, b) => (distance(b[0]) < distance(a[0]) ? b : a))[1];
}

function paletteAliases(name: string, colorFn: PaletteFn): string[] {
  const steps = Array.from({ length: HUE_STEPS }, (_, i) => {
    const hue = (i * 360) / HUE_STEPS;
    const rgb = Bun.color(colorFn(hue), '[rgb]');
    if (!rgb) {
      throw new Error(`Failed to parse color of palette '${name}' at hue ${hue}`);
    }
    const [r, g, b] = rgb;
    return { r, g, b, hudId: hudColorId(rgb) };
  });

  return steps.map(({ r, g, b, hudId }, i) => {
    const hudChanged = i === 0 || hudId !== steps[i - 1]!.hudId;
    return alias(
      `__c${i}`,
      `cl_crosshaircolor_r ${r}`,
      `cl_crosshaircolor_g ${g}`,
      `cl_crosshaircolor_b ${b}`,
      // Only update the HUD color when it changes.
      ...(hudChanged ? [`alias __hc cl_hud_color ${hudId}`, '__hud'] : []),
      `alias __nc __c${(i + 1) % HUE_STEPS}`,
    );
  });
}

// Build

async function getGitVersion(): Promise<string | null> {
  try {
    const result = await Bun.$`git describe --tags --always --dirty`.quiet().nothrow();
    if (result.exitCode !== 0) return null;
    return result.text().trim() || null;
  } catch {
    return null;
  }
}

function generateFiles(version: string | null): Record<string, string[]> {
  const entries = Object.entries(PALETTES);
  if (entries.length === 0) {
    throw new Error('At least one palette is required');
  }

  const files: Record<string, string[]> = {};

  // Palettes
  const paletteLoaders: string[] = [];
  for (const [name, colorFn] of entries) {
    if (!/^[a-z0-9_]+$/.test(name)) {
      throw new Error(`Invalid palette name '${name}': use only lowercase letters, digits, and underscores`);
    }
    const chunked = chunkAliasFiles(`palettes/${name}`, paletteAliases(name, colorFn));
    Object.assign(files, chunked.files);
    paletteLoaders.push(alias(`${PREFIX}_load_${name}`, ...chunked.execs, echo(`Loaded ${name} palette`)));
  }

  // Speed
  // mouse_x / mouse_y -> __tick -> __dN -> ... -> __d1 -> __nc -> __cI
  const maxDelay = Math.max(...SPEED_DELAYS);

  const core = [
    alias('__noop', ''),
    alias('__hud', '__noop'),
    alias('__hc', '__noop'),
    alias('__nc', '__c0'),
    alias('__tick', '__delay'),

    alias('__d1', '__nc', 'alias __tick __delay'),
    ...Array.from({ length: maxDelay - 1 }, (_, i) => alias(`__d${i + 2}`, `alias __tick __d${i + 1}`)),
    ...SPEED_DELAYS.map((delay, i) =>
      alias(
        `${PREFIX}_speed_${i + 1}`,
        `alias __delay __d${delay}`,
        'alias __tick __delay',
        echo(`Speed set to ${i + 1}`),
      ),
    ),

    ...paletteLoaders,

    alias(`${PREFIX}_on`, `exec ${OUT_BASE}/on`, `alias ${PREFIX}_toggle ${PREFIX}_off`),
    alias(`${PREFIX}_off`, `exec ${OUT_BASE}/off`, `alias ${PREFIX}_toggle ${PREFIX}_on`),
    alias(`${PREFIX}_toggle`, `${PREFIX}_on`),

    alias(`${PREFIX}_hud_sync_on`, 'alias __hud __hc', '__hud', echo('HUD sync on')),
    alias(`${PREFIX}_hud_sync_off`, 'alias __hud __noop', echo('HUD sync off')),
  ];

  const coreChunked = chunkAliasFiles('core', core);
  Object.assign(files, coreChunked.files);

  // Bind strings need quotes, so they must live in files instead of alias bodies.
  files['on'] = ['bind mouse_x "__tick; yaw"', 'bind mouse_y "__tick; pitch"', echo('On')];
  files['off'] = ['bind mouse_x yaw', 'bind mouse_y pitch', echo('Off')];

  const defaultPalette = entries[0]![0];
  const initMessage = version ? `[RainbowCrosshair] Initialized (${version})` : '[RainbowCrosshair] Initialized';
  files['init'] = [
    '// https://github.com/T1ckbase/cs2-rainbow-crosshair',
    ...coreChunked.execs,
    `${PREFIX}_load_${defaultPalette}`,
    `${PREFIX}_speed_${DEFAULT_SPEED}`,
    `echoln "${initMessage}"`,
  ];

  return files;
}

async function build() {
  const files = generateFiles(await getGitVersion());
  rmSync(OUT_DIR, { recursive: true, force: true });
  await Promise.all(
    Object.entries(files).map(([file, lines]) => Bun.write(path.join(OUT_DIR, `${file}.cfg`), `${lines.join('\n')}\n`)),
  );
}

await build();
