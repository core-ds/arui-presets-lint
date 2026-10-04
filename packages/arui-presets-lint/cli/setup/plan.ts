import { KNIP_CONFIG_LOCATIONS } from 'knip/session';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

import { findExternalConfigs } from './configs.js';
import { planPresets } from './presets.js';
import { planScripts } from './scripts.js';
import { type Edit, isRecord, type Manifest, type SetupPlan } from './types.js';

const eslintFile = 'eslint.config.mts';
const flatConfig = `import { defineConfig, eslintConfig } from 'arui-presets-lint/eslint';

export default defineConfig(eslintConfig);
`;

const knipConfig = `import knipConfig from 'arui-presets-lint/knip';

export default knipConfig;
`;

async function matchesTemplate(file: string, template: string): Promise<boolean> {
    if (!(await lstat(file)).isFile()) {
        return false;
    }

    return (await readFile(file, 'utf8')).replaceAll('\r\n', '\n') === template;
}

function canResolveTypeScript(packagePath: string): boolean {
    // В монорепозитории TypeScript может быть установлен в корне.
    try {
        createRequire(path.resolve(packagePath)).resolve('typescript');
        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') {
            throw error;
        }
        return false;
    }
}

function warnAboutDependencies(
    pkg: Manifest,
    packagePath: string,
    usesEslintPreset: boolean,
    warnings: string[],
): void {
    const deps = [pkg.dependencies, pkg.devDependencies].filter(isRecord);

    if (
        usesEslintPreset &&
        deps.every((dep) => dep.typescript === undefined) &&
        !canResolveTypeScript(packagePath)
    ) {
        warnings.push('Для работы пресета ESLint добавьте typescript в devDependencies проекта.');
    }

    if (deps.every((dep) => dep['arui-presets-lint'] === undefined)) {
        warnings.push(
            'Добавьте arui-presets-lint в devDependencies через пакетный менеджер проекта.',
        );
    }

    if (deps.some((dep) => dep.knip !== undefined)) {
        warnings.push('Прямая зависимость knip сохранена: проверьте конфликт версий с пресетом.');
    }
}

function planEslint(
    pkg: Manifest,
    configs: { hasFlat: boolean; hasLegacyFile: boolean },
    warnings: string[],
): Edit | undefined {
    const { hasFlat, hasLegacyFile } = configs;

    if (!hasFlat && !hasLegacyFile && pkg.eslintConfig === undefined) {
        return { file: eslintFile, before: null, after: flatConfig };
    }
    if (hasLegacyFile || pkg.eslintConfig !== undefined) {
        warnings.push(
            'Старый ESLint-конфиг сохранен: перенесите пользовательские правила в flat config вручную.',
        );
    }
}

export async function planSetup(cwd: string): Promise<SetupPlan> {
    const packagePath = path.join(cwd, 'package.json');
    const stat = await lstat(packagePath);

    if (!stat.isFile()) {
        throw new Error('package.json должен быть обычным файлом.');
    }

    const before = await readFile(packagePath, 'utf8');
    const pkg: unknown = JSON.parse(before);

    if (!isRecord(pkg)) {
        throw new Error('package.json должен содержать объект.');
    }

    if (pkg.scripts !== undefined && !isRecord(pkg.scripts)) {
        throw new Error('Поле scripts должно быть объектом.');
    }

    const original = JSON.stringify(pkg);
    const existing = await readdir(cwd);
    const edits: Edit[] = [];
    const warnings: string[] = [];
    const has = (pattern: RegExp) => existing.some((file) => pattern.test(file));
    const add = (file: string, after: string) => edits.push({ file, before: null, after });

    const externalConfigs = await findExternalConfigs(cwd, existing, warnings);
    const eslintEdit = planEslint(
        pkg,
        {
            hasFlat: externalConfigs.has('eslint'),
            hasLegacyFile: has(/^\.eslintrc(?:\.(?:json|ya?ml|c?js))?$/),
        },
        warnings,
    );
    if (eslintEdit) {
        edits.push(eslintEdit);
    }

    const knipFile = KNIP_CONFIG_LOCATIONS.find((file) => existing.includes(file));

    if (!knipFile && pkg.knip === undefined) {
        add('knip.ts', knipConfig);
    } else if (
        pkg.knip !== undefined ||
        knipFile !== 'knip.ts' ||
        !(await matchesTemplate(path.join(cwd, knipFile), knipConfig))
    ) {
        warnings.push('Конфиг Knip сохранен: проверьте, что он расширяет arui-presets-lint/knip.');
    }

    if (!externalConfigs.has('secretlint') && pkg.secretlint === undefined) {
        add(
            '.secretlintrc.json',
            `${JSON.stringify(
                {
                    rules: [{ id: '@secretlint/secretlint-rule-preset-recommend' }],
                },
                null,
                4,
            )}\n`,
        );
    }

    planPresets(cwd, pkg, externalConfigs);

    // Новые TS-конфиги могут не входить в include существующего проекта.
    const typedConfigs = edits
        .map((edit) => edit.file)
        .filter((file) => file.endsWith('.ts') || file.endsWith('.mts'));

    if (typedConfigs.length > 0) {
        warnings.push(
            `Проверьте include в tsconfig.json или allowDefaultProject ESLint для новых файлов: ${typedConfigs.join(', ')}.`,
        );
    }

    planScripts(pkg, warnings);

    const usesEslintPreset =
        eslintEdit !== undefined ||
        (existing.includes(eslintFile) &&
            (await matchesTemplate(path.join(cwd, eslintFile), flatConfig)));

    warnAboutDependencies(pkg, packagePath, usesEslintPreset, warnings);

    // При повторном запуске не переписываем package.json, если настройки уже совпадают.
    if (original !== JSON.stringify(pkg)) {
        // Сохраняем отступы и переносы строк исходного файла.
        const indent = /^([ \t]+)"/m.exec(before)?.[1] ?? ' '.repeat(4);
        const newline = before.includes('\r\n') ? '\r\n' : '\n';
        const after = `${JSON.stringify(pkg, null, indent)}\n`.replaceAll('\n', newline);

        edits.push({ file: 'package.json', before, after });
    }
    return { edits, warnings };
}
