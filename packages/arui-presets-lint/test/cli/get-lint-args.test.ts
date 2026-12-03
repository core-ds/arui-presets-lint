import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';

import { commands } from '../../cli/commands.js';
import { getLintArgs } from '../../cli/get-lint-args.js';

const names = ['--names', 'stylelint,eslint,prettier,knip,secretlint'];

async function createProject(manifest?: string): Promise<string> {
    const projectDir = await mkdtemp(path.join(os.tmpdir(), 'arui-lint-'));
    onTestFinished(() => rm(projectDir, { recursive: true, force: true }));

    if (manifest !== undefined) {
        await writeFile(path.join(projectDir, 'package.json'), manifest);
    }

    return projectDir;
}

describe('getLintArgs', () => {
    it.each([
        { scenario: 'без package.json', manifest: undefined },
        { scenario: 'без scripts', manifest: '{}' },
    ])('использует пять встроенных проверок $scenario', async ({ manifest }) => {
        const projectDir = await createProject(manifest);

        expect(await getLintArgs(projectDir, false)).toEqual([
            ...names,
            commands.styles.command,
            commands.scripts.command,
            commands['format:check'].command,
            commands.knip.command,
            commands.secretlint.command,
        ]);
    });

    it.each([
        { mode: 'параллельно', sequential: false, options: [] },
        { mode: 'последовательно', sequential: true, options: ['--max-processes', '1'] },
    ])('берёт непустые переопределения ($mode)', async ({ sequential, options }) => {
        const projectDir = await createProject(
            JSON.stringify({
                scripts: {
                    'lint:styles': '',
                    'lint:scripts': 'eslint src',
                    'format:check': 'prettier --check src',
                    'lint:unused': ' \t ',
                    'lint:fix': 'eslint --fix src',
                },
            }),
        );

        expect(await getLintArgs(projectDir, sequential)).toEqual([
            ...options,
            ...names,
            commands.styles.command,
            'node --run lint:scripts',
            'node --run format:check',
            commands.knip.command,
            commands.secretlint.command,
        ]);
    });

    it.each([{ scripts: null }, { scripts: [] }, { scripts: 'lint' }])(
        'отклоняет некорректное поле scripts (%j)',
        async (manifest) => {
            const projectDir = await createProject(JSON.stringify(manifest));

            await expect(getLintArgs(projectDir, false)).rejects.toThrow(
                `Invalid "scripts" in ${path.join(projectDir, 'package.json')}: expected an object`,
            );
        },
    );

    it('сообщает об ошибке в package.json', async () => {
        const projectDir = await createProject('{');

        await expect(getLintArgs(projectDir, false)).rejects.toThrow(SyntaxError);
    });

    it('сообщает об ошибке чтения package.json', async () => {
        const projectDir = await createProject();
        await mkdir(path.join(projectDir, 'package.json'));

        await expect(getLintArgs(projectDir, false)).rejects.toHaveProperty('code', 'EISDIR');
    });
});
