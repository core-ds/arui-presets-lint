#!/usr/bin/env node

import { execa, ExecaError } from 'execa';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { styleText } from 'node:util';

import { commands } from './commands.js';
import { getLintArgs } from './get-lint-args.js';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const enableEcho = process.argv[2] === '--echo';
const alias = enableEcho ? process.argv[3] : process.argv[2];
const sequential = alias === 'lint:sequential';
const isLint = alias === 'lint' || sequential;

const extraArgs = process.argv.slice(enableEcho ? 4 : 3);

if (alias === 'init') {
    try {
        const { setupProject } = await import('./setup.js');
        await setupProject(process.cwd(), extraArgs);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (extraArgs.includes('--json')) {
            console.log(JSON.stringify({ exitCode: 1, error: message, results: [] }));
        } else {
            console.error(message);
        }
        process.exitCode = 1;
    }
} else {
    if (!alias || (!isLint && !Object.hasOwn(commands, alias))) {
        const availableCommands = [...Object.keys(commands), 'lint', 'lint:sequential', 'init'];
        console.error(`Please specify one of available commands: ${availableCommands.join(' ')}`);

        process.exit(-1);
    }

    if (isLint && extraArgs.length > 0) {
        console.error(`Usage: arui-presets-lint ${alias}`);
        process.exit(1);
    }

    const { label, command } = isLint
        ? { label: 'lint', command: 'concurrently' }
        : commands[alias as keyof typeof commands];
    const colorOptions = { stream: process.stderr };
    const running = styleText('cyan', '⏳ Running', colorOptions);

    const startTime = performance.now();
    let status = 'passed';

    try {
        const args = isLint ? await getLintArgs(process.cwd(), sequential) : extraArgs;

        if (enableEcho) {
            console.log('>>', command, ...(isLint ? args.map((arg) => JSON.stringify(arg)) : args));
        }

        console.error(`${running} ${label}...`);
        await execa(command, args, {
            shell: !isLint,
            preferLocal: true,
            localDir: packageRoot,
            stdio: ['pipe', 'inherit', 'inherit'],
        });
    } catch (error: unknown) {
        status = 'failed';
        console.error(error instanceof Error ? error.message : 'Unknown error');
        process.exitCode = error instanceof ExecaError ? (error.exitCode ?? 1) : 1;
    }

    const duration = ((performance.now() - startTime) / 1000).toFixed(1);
    const statusText = styleText(status === 'passed' ? 'green' : 'red', status, colorOptions);

    console.error(`${label} ${statusText} (${duration} s)`);
}
