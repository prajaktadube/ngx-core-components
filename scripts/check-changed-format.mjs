import { execFileSync, spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import prettier from 'prettier';

const [baseRevision, ...files] = process.argv.slice(2);
if (!baseRevision) {
  throw new Error('Usage: node scripts/check-changed-format.mjs <base-revision> [file ...]');
}

if (files.length === 0) {
  console.log('No changed source files to format-check.');
  process.exit(0);
}

execFileSync('git', ['rev-parse', '--verify', `${baseRevision}^{commit}`], { stdio: 'ignore' });

let checked = 0;
let skipped = 0;
for (const file of files) {
  const baselineExists =
    spawnSync('git', ['cat-file', '-e', `${baseRevision}:${file}`], { stdio: 'ignore' }).status === 0;
  const options = { ...(await prettier.resolveConfig(file)), filepath: file };

  if (baselineExists) {
    const baseline = execFileSync('git', ['show', `${baseRevision}:${file}`], { encoding: 'utf8' });
    const formattedBaseline = await prettier.format(baseline, options);
    if (baseline !== formattedBaseline) {
      console.warn(`Skipping ${file}: it already has formatting differences in ${baseRevision}.`);
      skipped++;
      continue;
    }
  }

  const source = await readFile(file, 'utf8');
  const formattedSource = await prettier.format(source, options);
  if (source !== formattedSource) {
    console.error(`Formatting check failed: ${file}`);
    process.exitCode = 1;
  }
  checked++;
}

console.log(`Checked ${checked} changed source file(s); skipped ${skipped} with existing baseline formatting debt.`);
