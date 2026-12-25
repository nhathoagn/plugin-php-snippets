import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePaths } from './install.mjs';

function removeLink(targetPath, dryRun, label) {
  if (!fs.existsSync(targetPath)) {
    console.log(`[SKIP] ${label}: not installed (${targetPath})`);
    return;
  }

  const stat = fs.lstatSync(targetPath);
  if (!stat.isSymbolicLink()) {
    console.log(`[WARN] ${label}: ${targetPath} is not a symlink/junction; skipped to avoid data loss.`);
    return;
  }

  if (dryRun) {
    console.log(`[DRY-RUN] ${label}: would remove link ${targetPath}`);
    return;
  }

  fs.rmSync(targetPath, { recursive: true, force: true });
  console.log(`[OK]   ${label}: removed ${targetPath}`);
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    console.log('Usage: node scripts/uninstall.mjs [--dry-run] [--skip-winc] [--skip-vscode]');
    return;
  }

  const dryRun = args.has('--dry-run');
  const skipWinc = args.has('--skip-winc');
  const skipVSCode = args.has('--skip-vscode');
  const paths = resolvePaths();

  console.log(`Platform: ${process.platform}${dryRun ? ' (DRY-RUN)' : ''}\n`);

  if (!skipWinc) {
    removeLink(paths.wincPluginLink, dryRun, 'Winc plugin');
  }
  if (!skipVSCode) {
    removeLink(paths.vscodeExtLink, dryRun, 'VS Code snippets');
  }

  console.log('\nDone! Source files and global Intelephense were kept untouched.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
