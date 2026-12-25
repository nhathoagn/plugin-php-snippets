import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_ID = 'local.php-snippets';
const VSCODE_EXT_DIR_NAME = 'local.php-laravel-be-snippets-1.0.0';
const INTELEPHENSE_VSCODE_EXT = 'bmewburn.vscode-intelephense-client';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');

export function resolvePaths(platform = process.platform, homeDir = os.homedir(), env = process.env) {
  if (platform === 'win32') {
    const appData = env.APPDATA || path.join(homeDir, 'AppData', 'Roaming');
    return {
      wincConfigDir: path.join(appData, 'winc'),
      wincConfigFile: path.join(appData, 'winc', 'config.json'),
      wincPluginLink: path.join(appData, 'winc', 'plugins', PLUGIN_ID),
      vscodeExtLink: path.join(homeDir, '.vscode', 'extensions', VSCODE_EXT_DIR_NAME),
      vscodeSettingsFile: path.join(appData, 'Code', 'User', 'settings.json'),
      linkType: 'junction',
    };
  }

  if (platform === 'darwin') {
    const appSupport = path.join(homeDir, 'Library', 'Application Support');
    return {
      wincConfigDir: path.join(appSupport, 'winc'),
      wincConfigFile: path.join(appSupport, 'winc', 'config.json'),
      wincPluginLink: path.join(appSupport, 'winc', 'plugins', PLUGIN_ID),
      vscodeExtLink: path.join(homeDir, '.vscode', 'extensions', VSCODE_EXT_DIR_NAME),
      vscodeSettingsFile: path.join(appSupport, 'Code', 'User', 'settings.json'),
      linkType: 'dir',
    };
  }

  const xdgConfig = env.XDG_CONFIG_HOME || path.join(homeDir, '.config');
  return {
    wincConfigDir: path.join(xdgConfig, 'winc'),
    wincConfigFile: path.join(xdgConfig, 'winc', 'config.json'),
    wincPluginLink: path.join(xdgConfig, 'winc', 'plugins', PLUGIN_ID),
    vscodeExtLink: path.join(homeDir, '.vscode', 'extensions', VSCODE_EXT_DIR_NAME),
    vscodeSettingsFile: path.join(xdgConfig, 'Code', 'User', 'settings.json'),
    linkType: 'dir',
  };
}

export function stripJsonc(raw) {
  let out = '';
  let i = 0;
  let inString = false;
  let escaped = false;

  while (i < raw.length) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      i++;
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      i += 2;
      while (i < raw.length && raw[i] !== '\n') i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < raw.length && !(raw[i] === '*' && raw[i + 1] === '/')) i++;
      i += 2;
      continue;
    }

    out += ch;
    i++;
  }

  return out.replace(/,\s*([}\]])/g, '$1');
}

export function deepMerge(target, patch) {
  const result = { ...target };
  for (const [key, value] of Object.entries(patch)) {
    if (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      result[key] !== null &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    ) {
      result[key] = deepMerge(result[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

function commandExists(cmd) {
  const checker = process.platform === 'win32' ? 'where' : 'which';
  const res = spawnSync(checker, [cmd], { stdio: 'ignore' });
  return res.status === 0;
}

function findVSCodeCli() {
  if (commandExists('code')) return 'code';
  if (process.platform === 'darwin') {
    const macBin = '/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code';
    if (fs.existsSync(macBin)) return macBin;
  }
  return null;
}

function linkPlugin(src, dest, linkType, dryRun, label) {
  const normalizedSrc = path.resolve(src);

  if (fs.existsSync(dest)) {
    const stat = fs.lstatSync(dest);
    if (stat.isSymbolicLink()) {
      let existingTarget = '';
      try {
        existingTarget = path.resolve(fs.realpathSync(dest));
      } catch {
        existingTarget = '';
      }
      if (existingTarget.toLowerCase() === normalizedSrc.toLowerCase()) {
        console.log(`[SKIP] ${label}: already linked -> ${dest}`);
        return;
      }
      if (dryRun) {
        console.log(`[DRY-RUN] ${label}: would replace symlink ${dest} -> ${normalizedSrc}`);
        return;
      }
      fs.rmSync(dest, { recursive: true, force: true });
    } else {
      console.log(`[WARN] ${label}: ${dest} already exists as a real folder; skipped to avoid data loss.`);
      return;
    }
  }

  if (dryRun) {
    console.log(`[DRY-RUN] ${label}: would link ${dest} -> ${normalizedSrc} (${linkType})`);
    return;
  }

  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(normalizedSrc, dest, linkType);
  console.log(`[OK]   ${label}: linked ${dest} -> ${normalizedSrc}`);
}

function mergeJsonFile(filePath, patch, dryRun, label) {
  let current = {};
  const exists = fs.existsSync(filePath);

  if (exists) {
    const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    if (raw.trim().length > 0) {
      try {
        current = JSON.parse(stripJsonc(raw));
      } catch (err) {
        console.log(`[WARN] ${label}: could not parse ${filePath} (${err.message}); skipped.`);
        return;
      }
    }
  }

  const merged = deepMerge(current, patch);

  if (dryRun) {
    console.log(`[DRY-RUN] ${label}: would ${exists ? 'backup & merge' : 'create'} ${filePath}`);
    return;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  if (exists) {
    fs.copyFileSync(filePath, `${filePath}.bak`);
  }
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 2)}\n`, 'utf8');
  console.log(`[OK]   ${label}: updated ${filePath}${exists ? ' (backup: .bak)' : ''}`);
}

function installIntelephense(dryRun) {
  if (commandExists('intelephense')) {
    console.log('[SKIP] Intelephense LSP: already installed in PATH');
    return;
  }
  if (!commandExists('npm')) {
    console.log('[WARN] Intelephense LSP: npm not found in PATH; install Node.js/npm first.');
    return;
  }
  if (dryRun) {
    console.log('[DRY-RUN] Intelephense LSP: would run "npm install -g intelephense"');
    return;
  }
  console.log('[RUN]  Intelephense LSP: installing globally via npm...');
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const res = spawnSync(npmCmd, ['install', '-g', 'intelephense'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status === 0) {
    console.log('[OK]   Intelephense LSP: installed globally');
  } else {
    console.log(`[WARN] Intelephense LSP: npm exited with code ${res.status ?? 1}`);
  }
}

function installVSCodeIntelephense(dryRun) {
  const codeCli = findVSCodeCli();
  if (!codeCli) {
    console.log('[WARN] VS Code Intelephense: "code" CLI not found; install bmewburn.vscode-intelephense-client manually in VS Code.');
    return;
  }
  if (dryRun) {
    console.log(`[DRY-RUN] VS Code Intelephense: would run "${codeCli} --install-extension ${INTELEPHENSE_VSCODE_EXT}"`);
    return;
  }
  try {
    const installed = execFileSync(codeCli, ['--list-extensions'], {
      encoding: 'utf8',
      shell: process.platform === 'win32',
    });
    if (installed.toLowerCase().includes(INTELEPHENSE_VSCODE_EXT.toLowerCase())) {
      console.log(`[SKIP] VS Code Intelephense: ${INTELEPHENSE_VSCODE_EXT} already installed`);
      return;
    }
  } catch {
    // Proceed to install attempt
  }

  console.log(`[RUN]  VS Code Intelephense: installing ${INTELEPHENSE_VSCODE_EXT}...`);
  const res = spawnSync(codeCli, ['--install-extension', INTELEPHENSE_VSCODE_EXT], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status === 0) {
    console.log(`[OK]   VS Code Intelephense: installed ${INTELEPHENSE_VSCODE_EXT}`);
  } else {
    console.log(`[WARN] VS Code Intelephense: code CLI exited with code ${res.status ?? 1}`);
  }
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has('--help') || args.has('-h')) {
    console.log('Usage: node scripts/install.mjs [--dry-run] [--skip-winc] [--skip-vscode] [--skip-lsp]');
    return;
  }

  const dryRun = args.has('--dry-run');
  const skipWinc = args.has('--skip-winc');
  const skipVSCode = args.has('--skip-vscode');
  const skipLsp = args.has('--skip-lsp');

  const paths = resolvePaths();
  console.log(`Platform: ${process.platform}${dryRun ? ' (DRY-RUN)' : ''}`);
  console.log(`Source:   ${REPO_ROOT}\n`);

  if (!skipLsp && !skipWinc) {
    installIntelephense(dryRun);
  } else {
    console.log('[SKIP] Intelephense global npm install');
  }

  if (!skipWinc) {
    linkPlugin(REPO_ROOT, paths.wincPluginLink, paths.linkType, dryRun, 'Winc plugin');
    const wincPatch = {
      plugins: {
        enabled: true,
        active: {
          [PLUGIN_ID]: true,
        },
      },
      ...(skipLsp
        ? {}
        : {
            lsp: {
              enabled: true,
              autoStart: true,
              select: {
                php: 'intelephense',
              },
              servers: {
                intelephense: {
                  settings: {
                    intelephense: {
                      files: {
                        maxSize: 5000000,
                        exclude: [
                          '**/.git/**',
                          '**/node_modules/**',
                          '**/storage/**',
                          '**/bootstrap/cache/**',
                        ],
                      },
                      environment: {
                        phpVersion: '8.3.0',
                      },
                    },
                  },
                },
              },
            },
          }),
    };
    mergeJsonFile(paths.wincConfigFile, wincPatch, dryRun, 'Winc config');
  } else {
    console.log('[SKIP] Winc setup (--skip-winc)');
  }

  if (!skipVSCode) {
    linkPlugin(REPO_ROOT, paths.vscodeExtLink, paths.linkType, dryRun, 'VS Code snippets');
    if (!skipLsp) {
      installVSCodeIntelephense(dryRun);
      mergeJsonFile(
        paths.vscodeSettingsFile,
        {
          'php.suggest.basic': false,
          'php.validate.enable': false,
        },
        dryRun,
        'VS Code settings',
      );
    }
  } else {
    console.log('[SKIP] VS Code setup (--skip-vscode)');
  }

  console.log('\nDone! Restart Winc and reload VS Code to activate snippets & PHP IntelliSense.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
