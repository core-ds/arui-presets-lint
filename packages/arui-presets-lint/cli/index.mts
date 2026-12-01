#!/usr/bin/env node

import { execaCommand, ExecaError } from 'execa';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const prettierParams =
    '"./**/*.{ts,tsx,js,jsx,mjs,mts,cjs,cts,css,json,mjsx,cjsx,mtsx,ctsx}" --no-error-on-unmatched-pattern --cache';
const cacheFolder = './node_modules/.cache';

const commandsMap = {
    styles: {
        label: 'stylelint',
        shellCommand: `stylelint "**/*.css" --allow-empty-input --ignore-path .gitignore --ignore-path .stylelintignore --cache --cache-location="${cacheFolder}/stylelint/.stylelintcache"`,
    },
    scripts: {
        label: 'eslint',
        shellCommand: 'eslint .',
    },
    format: {
        label: 'prettier',
        shellCommand: `prettier --experimental-cli --write ${prettierParams}`,
    },
    'format:check': {
        label: 'prettier',
        shellCommand: `prettier --experimental-cli --check ${prettierParams}`,
    },
    knip: {
        label: 'knip',
        shellCommand: `knip --no-config-hints --cache --cache-location="${cacheFolder}/knip"`,
    },
    secretlint: {
        label: 'secretlint',
        shellCommand: `secretlint "**/*"`,
    },
} as const;

const commands = Object.keys(commandsMap);
const enableEcho = process.argv[2] === '--echo';
const command = enableEcho ? process.argv[3] : process.argv[2];

if (!command || !commands.includes(command)) {
    console.error(`Please specify one of available commands: ${commands.join(' ')}`);

    process.exit(-1);
}

const args = enableEcho ? process.argv.slice(4) : process.argv.slice(3);

const { label, shellCommand } = commandsMap[command as keyof typeof commandsMap];
const exec = [shellCommand, ...args].join(' ');

if (enableEcho) {
    console.log('>>', exec);
}

const colorOptions = { stream: process.stderr };
const running = styleText('cyan', '⏳ Running', colorOptions);

console.error(`${running} ${label}...`);

const startTime = performance.now();
let status = 'passed';

try {
    await execaCommand(exec, {
        shell: true,
        preferLocal: true,
        localDir: packageRoot,
        stdio: ['pipe', 'inherit', 'inherit'],
    });
} catch (error: unknown) {
    status = 'failed';

    if (error instanceof ExecaError) {
        console.error(error.message);
        process.exitCode = error.exitCode ?? 1;
    } else {
        console.error('Unknown error');
        process.exitCode = 1;
    }
}

const duration = ((performance.now() - startTime) / 1000).toFixed(1);
const statusText = styleText(status === 'passed' ? 'green' : 'red', status, colorOptions);

console.error(`${label} ${statusText} (${duration} s)`);
