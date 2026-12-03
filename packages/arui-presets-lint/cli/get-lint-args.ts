import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { commands } from './commands.js';

export async function getLintArgs(projectDir: string, sequential: boolean): Promise<string[]> {
    const manifestPath = path.join(projectDir, 'package.json');
    const manifest = await readFile(manifestPath, 'utf8').catch((error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') {
            throw error;
        }
        return '{}';
    });
    const { scripts = {} } = JSON.parse(manifest) as { scripts?: unknown };
    if (typeof scripts !== 'object' || scripts === null || Array.isArray(scripts)) {
        throw new TypeError(`Invalid "scripts" in ${manifestPath}: expected an object`);
    }

    const projectScripts = scripts as Record<string, unknown>;
    const checks = Object.values(commands).filter((command) => 'projectScript' in command);
    const names = checks.map(({ label }) => label).join(',');
    const checkCommands = checks.map(({ projectScript, command }) => {
        const script = projectScripts[projectScript];
        const isBlank = typeof script === 'string' && script.trim() === '';

        return Object.hasOwn(projectScripts, projectScript) && !isBlank
            ? `node --run ${projectScript}`
            : command;
    });

    const args = ['--names', names, ...checkCommands];

    return sequential ? ['--max-processes', '1', ...args] : args;
}
