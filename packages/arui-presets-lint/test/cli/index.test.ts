import { ExecaError } from 'execa';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

const { runProcess, getLintArgs, setupProject } = vi.hoisted(() => ({
    runProcess: vi.fn(),
    getLintArgs: vi.fn(),
    setupProject: vi.fn(),
}));

vi.mock(import('execa'), async (importOriginal) => ({
    ...(await importOriginal()),
    execa: runProcess,
}));
vi.mock(import('../../cli/get-lint-args.js'), () => ({ getLintArgs }));
vi.mock(import('../../cli/setup.js'), () => ({ setupProject }));

const packageRoot = path.resolve(import.meta.dirname, '../..');
const processOptions = {
    preferLocal: true,
    localDir: packageRoot,
    stdio: ['pipe', 'inherit', 'inherit'],
};
const statusLine = (label: string, status: 'passed' | 'failed'): RegExp =>
    new RegExp(String.raw`^${label} ${status} \(\d+\.\d s\)$`, 'u');

describe('CLI: разбор аргументов и запуск команд', () => {
    const originalArgv = process.argv;
    const originalExitCode = process.exitCode;
    const exit = new Error('process.exit');
    const exitProcess = vi.fn(() => {
        throw exit;
    });

    beforeEach(() => {
        vi.resetModules();
        runProcess.mockReset();
        getLintArgs.mockReset();
        setupProject.mockReset();

        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(process, 'exit').mockImplementation(exitProcess);

        process.exitCode = undefined;
    });

    afterEach(() => {
        process.argv = originalArgv;
        process.exitCode = originalExitCode;

        vi.restoreAllMocks();
    });

    async function runCli(...args: string[]): Promise<void> {
        process.argv = [...originalArgv.slice(0, 2), ...args];

        await import('../../cli/index.mjs');
    }

    function stderr(): string[] {
        return vi
            .mocked(console.error)
            .mock.calls.map(([message]) => stripVTControlCharacters(String(message)));
    }

    it.each([
        { scenario: 'без команды', args: [] },
        { scenario: 'с одним --echo', args: ['--echo'] },
        { scenario: 'с неизвестной командой', args: ['constructor'] },
    ])('выводит список доступных команд $scenario', async ({ args }) => {
        await expect(runCli(...args)).rejects.toBe(exit);

        expect(stderr()).toEqual([
            'Please specify one of available commands: styles scripts format format:check knip secretlint lint lint:sequential init',
        ]);
        expect(exitProcess).toHaveBeenCalledExactlyOnceWith(-1);
        expect(runProcess).not.toHaveBeenCalled();
    });

    it('передает опции init без запуска линтеров и вывода их статусов', async () => {
        await runCli('init', '--json');

        expect(setupProject).toHaveBeenCalledExactlyOnceWith(process.cwd(), ['--json']);
        expect(runProcess).not.toHaveBeenCalled();
        expect(getLintArgs).not.toHaveBeenCalled();
        expect(stderr()).toEqual([]);
        expect(process.exitCode).toBeUndefined();
    });

    it('возвращает JSON-ошибку init без сообщений о статусе линтеров', async () => {
        setupProject.mockRejectedValueOnce(new Error('Ошибка настройки'));

        await runCli('init', '--json');

        expect(console.log).toHaveBeenCalledExactlyOnceWith(
            JSON.stringify({ exitCode: 1, error: 'Ошибка настройки', results: [] }),
        );
        expect(stderr()).toEqual([]);
        expect(runProcess).not.toHaveBeenCalled();
        expect(process.exitCode).toBe(1);
    });

    it.each([
        ['styles', 'stylelint', 'stylelint "**/*.css" --allow-empty-input'],
        ['scripts', 'eslint', 'eslint . --concurrency auto'],
        ['format', 'prettier', 'prettier --experimental-cli --write'],
        ['format:check', 'prettier', 'prettier --experimental-cli --check'],
        ['knip', 'knip', 'knip --no-config-hints'],
        ['secretlint', 'secretlint', 'secretlint "**/*"'],
    ])('запускает %s и передаёт аргументы', async (alias, label, command) => {
        await runCli(alias, '--version');

        expect(runProcess).toHaveBeenCalledExactlyOnceWith(
            expect.stringContaining(command),
            ['--version'],
            { ...processOptions, shell: true },
        );
        expect(stderr()).toEqual([
            `⏳ Running ${label}...`,
            expect.stringMatching(statusLine(label, 'passed')),
        ]);
        expect(console.log).not.toHaveBeenCalled();
        expect(getLintArgs).not.toHaveBeenCalled();
        expect(process.exitCode).toBeUndefined();
    });

    it('выводит команду с аргументами при --echo', async () => {
        await runCli('--echo', 'scripts', '--concurrency', 'off');

        expect(console.log).toHaveBeenCalledExactlyOnceWith(
            '>>',
            'eslint . --concurrency auto',
            '--concurrency',
            'off',
        );
    });

    it.each([
        ['lint', false],
        ['lint:sequential', true],
    ])('запускает %s без shell и сохраняет пробелы в командах', async (alias, sequential) => {
        const args = ['--names', 'eslint', 'node --run lint:scripts'];
        getLintArgs.mockResolvedValueOnce(args);

        await runCli('--echo', alias);

        expect(getLintArgs).toHaveBeenCalledExactlyOnceWith(process.cwd(), sequential);
        expect(runProcess).toHaveBeenCalledExactlyOnceWith('concurrently', args, {
            ...processOptions,
            shell: false,
        });
        expect(console.log).toHaveBeenCalledExactlyOnceWith(
            '>>',
            'concurrently',
            '"--names"',
            '"eslint"',
            '"node --run lint:scripts"',
        );
        expect(stderr()).toEqual([
            '⏳ Running lint...',
            expect.stringMatching(statusLine('lint', 'passed')),
        ]);
    });

    it.each(['lint', 'lint:sequential'])('отклоняет дополнительные аргументы %s', async (alias) => {
        await expect(runCli(alias, '--fix')).rejects.toBe(exit);

        expect(stderr()).toEqual([`Usage: arui-presets-lint ${alias}`]);
        expect(exitProcess).toHaveBeenCalledExactlyOnceWith(1);
        expect(getLintArgs).not.toHaveBeenCalled();
        expect(runProcess).not.toHaveBeenCalled();
    });

    it.each([
        {
            error: Object.assign(new ExecaError(), { message: 'Ошибка проверки', exitCode: 7 }),
            message: 'Ошибка проверки',
            exitCode: 7,
        },
        {
            error: Object.assign(new ExecaError(), { message: 'Процесс прерван' }),
            message: 'Процесс прерван',
            exitCode: 1,
        },
        { error: 'Сбой', message: 'Unknown error', exitCode: 1 },
    ])('выводит статус ошибки: $message', async ({ error, message, exitCode }) => {
        runProcess.mockRejectedValueOnce(error);

        await runCli('scripts');

        expect(stderr()).toEqual([
            '⏳ Running eslint...',
            message,
            expect.stringMatching(statusLine('eslint', 'failed')),
        ]);
        expect(process.exitCode).toBe(exitCode);
        expect(exitProcess).not.toHaveBeenCalled();
    });

    it('завершает lint с ошибкой, если не удалось прочитать скрипты проекта', async () => {
        getLintArgs.mockRejectedValueOnce(new SyntaxError('Некорректный package.json'));

        await runCli('lint');

        expect(stderr()).toEqual([
            'Некорректный package.json',
            expect.stringMatching(statusLine('lint', 'failed')),
        ]);
        expect(process.exitCode).toBe(1);
        expect(runProcess).not.toHaveBeenCalled();
    });
});

describe('CLI: запуск в проекте', () => {
    const scriptNames = [
        'lint:styles',
        'lint:scripts',
        'format:check',
        'lint:unused',
        'lint:secrets',
    ];
    const cliPath = path.join(packageRoot, 'cli/index.mts');
    const tsxLoader = import.meta.resolve('tsx');

    it.each([
        { alias: 'lint', exitCode: 1, status: 'failed', sequential: false },
        { alias: 'lint:sequential', exitCode: 0, status: 'passed', sequential: true },
    ] as const)(
        '$alias запускает пять скриптов проекта',
        async ({ alias, exitCode, status, sequential }) => {
            const cwd = await mkdtemp(path.join(os.tmpdir(), 'arui lint-'));

            onTestFinished(() => rm(cwd, { recursive: true, force: true }));

            const printScript = 'node -p "process.env.NODE_RUN_SCRIPT_NAME"';
            const scripts = Object.fromEntries(scriptNames.map((name) => [name, printScript]));

            if (exitCode > 0) {
                scripts['lint:scripts'] += ' && node -e "process.exit(7)"';
            }

            await writeFile(path.join(cwd, 'package.json'), JSON.stringify({ scripts }));

            const result = spawnSync(process.execPath, ['--import', tsxLoader, cliPath, alias], {
                cwd,
                encoding: 'utf8',
                timeout: 10_000,
            });

            expect(result.error).toBeUndefined();
            expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(exitCode);
            expect(stripVTControlCharacters(result.stderr).trimEnd().split('\n').at(-1)).toMatch(
                statusLine('lint', status),
            );

            const reportedScripts = [
                ...stripVTControlCharacters(result.stdout).matchAll(/^\[\w+\] ([\w:]+)$/gmu),
            ].map((match) => match[1]);

            expect(sequential ? reportedScripts : reportedScripts.toSorted()).toEqual(
                sequential ? scriptNames : scriptNames.toSorted(),
            );
        },
        15_000,
    );
});
