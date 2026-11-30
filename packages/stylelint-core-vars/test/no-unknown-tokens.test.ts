import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

import plugins from '../lib/index.js';
import { RULE_NO_UNKNOWN_TOKENS } from '../lib/no-unknown-tokens.js';

const lint = (
    code: string,
    options: { codeFilename?: string; fix?: boolean; referenceFiles?: string } = {},
) =>
    stylelint.lint({
        code,
        codeFilename: options.codeFilename,
        fix: options.fix,
        config: {
            plugins,
            referenceFiles: options.referenceFiles,
            rules: { [RULE_NO_UNKNOWN_TOKENS]: true },
        },
    });

describe('проверка имен токенов дизайн-системы', () => {
    it('подсказывает существующий токен и выделяет его имя даже при --fix', async () => {
        const code = `.button {
    padding: var(--gap-xss);
}`;
        const report = await lint(code, { fix: true });

        expect(report.code).toBe(code);
        expect(report.results[0].warnings).toEqual([
            expect.objectContaining({
                rule: RULE_NO_UNKNOWN_TOKENS,
                text: `Неизвестный токен дизайн-системы '--gap-xss'. Возможно, подойдет '--gap-xs'. (${RULE_NO_UNKNOWN_TOKENS})`,
                line: 2,
                column: 18,
                endColumn: 27,
            }),
        ]);
    });

    it('проверяет вложенный fallback и игнорирует ссылки в комментариях и строках', async () => {
        const { results } = await lint(`.button {
    padding: var(--local-spacing, VAR(/* токен */ --gap-xss, 8px));
    /* padding: var(--gap-unknown); */
    content: 'var(--gap-unknown)';
}`);

        expect(results[0].warnings).toEqual([
            expect.objectContaining({
                line: 2,
                column: 51,
                endColumn: 60,
            }),
        ]);
        expect(results[0].warnings[0].text).toContain("'--gap-xss'");
    });

    it('сообщает о неизвестном токене без близкого варианта', async () => {
        const { results } = await lint('.button { padding: var(--gap-unrecognized, 8px); }');

        expect(results[0].warnings).toEqual([
            expect.objectContaining({
                text: `Неизвестный токен дизайн-системы '--gap-unrecognized' (${RULE_NO_UNKNOWN_TOKENS})`,
            }),
        ]);
    });

    it('пропускает известные, устаревшие и объявленные в файле переменные', async () => {
        const { results } = await lint(`.button {
    padding: var(--gap-widget);
    margin: var(--gap-registered);
    gap: var(--gap-xs);
    box-shadow: var(--shadow-xs);
    border-radius: var(--border-radius-m);
    font-family: var(--font-family-system);
    color: var(--color-static-corpbg-neutral);
    background: var(--color-dark-indigo-10-flat);
    width: var(--app-width);
}
:root { --gap-widget: 8px; }
@property --gap-registered {
    syntax: '<length>';
    inherits: false;
    initial-value: 8px;
}`);

        expect(results[0].warnings).toEqual([]);
    });

    it('учитывает глобальные переменные из referenceFiles', async () => {
        const referenceFiles = path.join(import.meta.dirname, 'fixtures/project-tokens.css');
        const { results } = await lint('.button { padding: var(--gap-app); }', {
            referenceFiles,
        });

        expect(results[0].warnings).toEqual([]);
    });

    it('декодирует CSS-экранирование объявлений и ссылок', async () => {
        const code = String.raw`.button { --gap-\74 emporary: 8px; gap: var(--gap-temporary); padding: var(--gap-\78 ss); }`;
        const { results } = await lint(code);
        const [warning] = results[0].warnings;
        const escaped = String.raw`--gap-\78 ss`;

        expect(results[0].warnings).toHaveLength(1);
        expect(warning.text).toContain("'--gap-xss'. Возможно, подойдет '--gap-xs'");
        expect(warning.column).toBe(code.indexOf(escaped) + 1);
        expect(warning.endColumn).toBe(warning.column + escaped.length);
    });

    it('находит токены и официальные темы отдельно для каждого приложения монорепозитория', async () => {
        const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stylelint-project-tokens-'));
        const first = path.join(directory, 'packages/first');
        const second = path.join(directory, 'packages/second');

        const installCss = (app: string, name: string, file: string, css: string) => {
            const packageDirectory = path.join(app, 'node_modules', name);
            fs.mkdirSync(packageDirectory, { recursive: true });
            fs.writeFileSync(path.join(packageDirectory, 'package.json'), JSON.stringify({ name }));
            fs.writeFileSync(path.join(packageDirectory, file), css);
        };

        try {
            installCss(
                first,
                '@alfalab/core-components-vars',
                'gaps.css',
                ':root { --gap-xs: 8px; }',
            );
            installCss(
                second,
                '@alfalab/core-components-vars',
                'gaps.css',
                ':root { --gap-new: 8px; }',
            );
            installCss(
                first,
                '@alfalab/core-components-themes',
                'click.css',
                ':root { --gap-8: 8px; --color-light-accent-primary: #c00; }',
            );

            const code =
                "@import '@alfalab/core-components-themes/click.css';\n\n.button { gap: var(--gap-8); color: var(--color-light-accent-primary); padding: var(--gap-xs); margin: var(--gap-xss); }";
            const firstResult = await lint(code, { codeFilename: path.join(first, 'button.css') });
            const firstWarnings = firstResult.results[0].warnings;
            expect(firstWarnings).toHaveLength(1);
            expect(firstWarnings[0].text).toContain("'--gap-xss'. Возможно, подойдет '--gap-xs'");

            const secondResult = await lint(
                '.button { gap: var(--gap-new); padding: var(--gap-xs); }',
                {
                    codeFilename: path.join(second, 'button.css'),
                },
            );
            const secondWarnings = secondResult.results[0].warnings;
            expect(secondWarnings).toHaveLength(1);
            expect(secondWarnings[0].text).toContain("Неизвестный токен дизайн-системы '--gap-xs'");
        } finally {
            fs.rmSync(directory, { recursive: true, force: true });
        }
    });
});
