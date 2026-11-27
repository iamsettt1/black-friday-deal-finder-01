// DealBeacon's hand-in: copies the static site (app/) and its screenshots into
// the grader's output directory and writes the dossier the judge reads.
//
// Run outside the grader with MAKEFUN_OUTPUT_DIR standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Node 22, standard library only. The vendored make.fun library is left exactly
// as the kit shipped it: the scorer rebuilds the dossier with its own copy and
// the two must match byte for byte, so nothing here touches that file.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps below are the scorer's own: at most 4 screenshots, none over 256 KiB;
// at most 993 files and directories in app/, 16 MiB of app files in all. The
// dossier itself is capped at 160 KiB of source text. Keeping the site small
// (plain CSS, no frameworks, no images) leaves plenty of room under every cap.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
