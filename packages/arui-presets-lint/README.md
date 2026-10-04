# Общая конфигурация линтеров

[![npm][npm-img]][npm]
[![license][license-img]][license]

[license]: https://opensource.org/licenses/MIT
[license-img]: https://img.shields.io/badge/License-MIT-brightgreen.svg
[npm-img]: https://img.shields.io/npm/v/arui-presets-lint.svg
[npm]: https://www.npmjs.org/package/arui-presets-lint

<br />

Набор конфигурационных файлов для валидации react/node/typescript-проектов.

[Как я могу внести изменения?](./CONTRIBUTING.md)

🚀 [Миграция на версию 12 с 11 и предыдущих версий](./MIGRATION_GUIDE.md)

## Установка и обновление

Требуется Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`.

Установить библиотеку в проект нужно как dev dependency:

```sh
    yarn add -D arui-presets-lint
```

> ⚠️ С версии 8.0.0 библиотеке более не требуется установка peer dependency

Далее произвести следующие настройки:

## [Prettier](https://prettier.io/)/[Stylelint](https://stylelint.io/)/[commitlint](https://commitlint.js.org/)

> конфиги этих линтеров подключаются через `package.json`:

```json
{
    "prettier": "arui-presets-lint/prettier",
    "stylelint": { "extends": "arui-presets-lint/stylelint" },
    "commitlint": { "extends": "./node_modules/arui-presets-lint/commitlint" }
}
```

## [knip](https://knip.dev)

knip находит неиспользуемые файлы, зависимости и экспорты

Создайте в корне проекта файл `knip.ts` со следующим содержанием:

```typescript
import config from 'arui-presets-lint/knip';

export default config;
```

Если нужно расширить конфиг на уровне проекта:

```typescript
import { type KnipConfig } from 'knip';

import baseConfig from 'arui-presets-lint/knip';

export default {
    ...baseConfig,
    // например, добавить зависимости, которые используются неявно
    ignoreDependencies: [...baseConfig.ignoreDependencies, 'some-implicit-dependency'],
} satisfies KnipConfig;
```

Подробнее про настройку: [документация knip](https://knip.dev/overview/configuration).

## [secretlint](https://github.com/secretlint/secretlint)

secretlint ищет в файлах проекта случайно закоммиченные секреты:
ключи AWS, приватные ключи, basic auth в url и т.д. Рекомендуемые правила встроены и
применяются по умолчанию, если конфиг не задан.

Для собственных настроек добавьте в корень проекта файл `.secretlintrc.json`.
Рекомендуемый пресет можно подключить явно:

```json
{
    "rules": [
        {
            "id": "@secretlint/secretlint-rule-preset-recommend"
        }
    ]
}
```

## ESLint

> Для настройки eslint нужно создать в корне проекта файл `eslint.config.mts` со следующим содержанием:

```typescript
import { defineConfig, eslintConfig } from 'arui-presets-lint/eslint';

export default defineConfig(eslintConfig);
```

Если нужно расширить конфиг eslint на уровне проекта, дополнить его какими-то плагинами, можно это сделать подобным способом:

```typescript
import pluginCypress from 'eslint-plugin-cypress';
import { defineConfig, eslintConfig, CYPRESS_SCOPE } from 'arui-presets-lint/eslint';

export default defineConfig(eslintConfig, [
    {
        rules: {
            'no-console': 'off',
            'max-lines': 'off',
        },
    },
    pluginCypress.configs.recommended,
    {
        files: [CYPRESS_SCOPE],
        rules: {
            'cypress/no-unnecessary-waiting': 'warn',
        },
    },
]);
```

Не забывайте про директиву files, её нужно указывать, если правило переопределяется (не выключается). Константы можно импортировать из arui-presets-lint, например:

```typescript
import { defineConfig, eslintConfig, TYPESCRIPT_SCRIPTS_SCOPE } from 'arui-presets-lint/eslint'

export default defineConfig(eslintConfig, [
    {
        rules: {
            '@typescript-eslint/consistent-type-assertions': 'warning',
        }
        files: [TYPESCRIPT_SCRIPTS_SCOPE],
    },
]);
```

Если в проекте есть файлы typescript, которые не добавлены в `tsconfig.json`, или исключены из него принудительно, то eslint выдаст ошибку `<filename> was not found by the project service. Consider either including it in the tsconfig.json or including it in allowDefaultProject`. Есть несколько способов решения этой проблемы:

- (Рекомендуется) Добавить нужные файлы через опцию allowDefaultProject:

```typescript
import { defineConfig, eslintConfig, TYPESCRIPT_SCRIPTS_SCOPE } from 'arui-presets-lint/eslint';

export default defineConfig(eslintConfig, [
    {
        languageOptions: {
            parserOptions: {
                projectService: {
                    // Это позволит eslint линтить файлы, даже если они не указаны в tsconfig.json
                    // Обратите внимание, что включить '**' тут нельзя, влияет на производительность!
                    // https://typescript-eslint.io/packages/parser/#allowdefaultproject
                    // Конкретно тут - разрешаем линтить все файлы с расширениями .ts, .mts и .cts в корневой директории проекта
                    allowDefaultProject: ['*.ts', '*.mts', '*.cts'],
                },
            },
        },
        files: [TYPESCRIPT_SCRIPTS_SCOPE],
    },
]);
```

- (НЕ рекомендуется) Добавить файлы в globalIgnores. В этом случае eslint не будет его проверять:

```typescript
import { defineConfig, globalIgnores, eslintConfig } from 'arui-presets-lint/eslint';

export default defineConfig(eslintConfig, [
    {
        globalIgnores(['eslint.config.mts', 'arui-scripts.config.ts', 'playwright.config.ts']),
    },
]);
```

## Запуск линтеров в cli

### Настройка проекта

Запускайте команду из корня проекта, где находится `package.json`.

Пакет `arui-presets-lint` должен быть уже установлен.

```sh
arui-presets-lint init
```

`init` создает недостающие конфиги ESLint, Knip и Secretlint.
В `package.json` добавляет настройки Prettier, Stylelint и commitlint, а также скрипты проверки и форматирования. Пользовательские конфиги и скрипты сохраняются.

Обычный запуск выводит краткую сводку изменений, замечания и команду проверки проекта.
С флагом `--json` команда применяет настройки и выводит отчет об изменениях и предупреждениях в JSON.

После настройки конфигов добавьте `"lint": "arui-presets-lint lint"` в `scripts` файла `package.json`.
Команда запускает Stylelint, ESLint, проверку форматирования Prettier, Knip и Secretlint параллельно.

Чтобы снизить пиковую нагрузку на процессор и память, используйте `arui-presets-lint lint:sequential` - в этом случае проверки будут выполняться медленнее.
В обоих режимах команда дожидается всех проверок и возвращает ненулевой код, если хотя бы одна завершилась с ошибкой.

Обе команды используют один набор проверок. Их можно настроить через скрипты `lint:styles`,
`lint:scripts`, `format:check`, `lint:unused` и `lint:secrets` в `package.json` каталога запуска.
Непустые скрипты запускаются через `node --run` без пакетного менеджера и без `pre`/`post`-скриптов.
Если скрипт отсутствует, пуст или содержит только пробельные символы, используется встроенная команда.
Например, так можно отключить многопоточность ESLint:

```json
{
    "scripts": {
        "lint": "arui-presets-lint lint",
        "lint:styles": "arui-presets-lint styles",
        "lint:scripts": "arui-presets-lint scripts --concurrency off",
        "format": "arui-presets-lint format",
        "format:check": "arui-presets-lint format:check",
        "lint:fix": "yarn lint:styles --fix && yarn lint:scripts --fix && yarn format && yarn lint:unused --fix && yarn lint:secrets",
        "lint:unused": "arui-presets-lint knip",
        "lint:secrets": "arui-presets-lint secretlint"
    }
}
```

> ⚠️ Не запускайте `lint:fix` автоматически - команда предназначена только для ручного запуска - она правит файлы (автофиксы линтеров, форматирование, удаление неиспользуемого кода в knip) и может что-то сломать. В CI используйте `lint`.

> В `lint:fix` выполняйте автофиксы линтеров и `format` последовательно через `&&`: при параллельном запуске инструменты могут затереть правки друг друга.

По умолчанию в CLI и пресете Lefthook ESLint запускается с `--concurrency auto`, в том числе в `lint:sequential`.
Для команды `scripts` можно переопределить число потоков или отключить многопоточность, если она замедляет проверку проекта:

```sh
arui-presets-lint scripts --concurrency 2
arui-presets-lint scripts --concurrency off
```

С `auto` ESLint сам выбирает число потоков: до 50 файлов проверка идёт в одном потоке, дальше — примерно поток на каждые 50 файлов, но не больше половины ядер процессора. Каждый поток заново загружает конфиг и плагины, а при анализе типов — и программу TypeScript, поэтому на небольших проектах многопоточность может замедлить проверку. В этом случае ESLint печатает предупреждение `ESLintPoorConcurrencyWarning` — отключите многопоточность в скрипте проекта:

```json
{
    "scripts": {
        "lint:scripts": "arui-presets-lint scripts --concurrency off"
    }
}
```

Чтобы eslint / stylelint / prettier / secretlint не проверял конкретные файлы и папки, можно исключить их с помощью файлов .eslintignore / .stylelintignore / .prettierignore / .secretlintignore Прописывать там файлы, которые уже есть в .gitignore не требуется!

> Вместо файла .eslintignore рекомендуется использовать globalIgnores в конфиге eslint ([подробнее](https://eslint.org/docs/latest/use/configure/ignore)). Импортируем функцию globalIgnores из `arui-presets-lint` вот так:

```typescript
import { defineConfig, globalIgnores } from 'arui-presets-lint/eslint';
...
```

> Для запуска eslint/stylelint рекомендуется использовать флаг [--max-warnings](https://eslint.org/docs/latest/user-guide/command-line-interface#--max-warnings), который позволяет ограничить количество возникающих предупреждений.

Пример такой конфигурации:

```json
{
    "scripts": {
        "lint:styles": "arui-presets-lint styles --max-warnings=0",
        "lint:scripts": "arui-presets-lint scripts --max-warnings=0",
        ...
    }
}
```

## [lefthook](https://github.com/evilmartians/lefthook)

> Lefthook настраивает гит-хуки в проекте согласно yml-конфигу

Создайте в корне проекта файл lefthook.yml,
он должен содержать следующее:

```yaml
extends:
    - ./node_modules/arui-presets-lint/lefthook/index.yml
```

Затем подключите хуки к репозиторию: `npx --no-install lefthook install`

В `pre-push` форматирование проверяется командой `check-format` параллельно с линтерами. Если вы переопределяете или отключаете `check-scripts` / `check-styles`, настройте `check-format` отдельно. В `pre-commit` Prettier сначала форматирует файлы, затем запускаются соответствующие линтеры.

Этот конфиг можно расширить специфичными для вашего проекта настройками, см. [документацию](https://lefthook.dev/configuration/) Примеры такого расширения:

```yml
extends:
    - ./node_modules/arui-presets-lint/lefthook/index.yml

pre-commit:
    commands:
        # Добавить сборку typescript на pre-commit:
        check-ts:
            run: npx --no-install tsc --noEmit

        # Запустить тесты, относящиеся к измененному файлу:
        run-tests:
            glob: '*.{js,ts,jsx,tsx,mts,mjs,cjs,cts}'
            run: npx --no-install jest --findRelatedTests --passWithNoTests {staged_files}
```

## Гибкая конфигурация

Так как `yarn run` в yarn 2+ не поддерживает возможность запускать бинарные файлы, которые не установлены как прямые зависимости, а `yarn dlx` не умеет запускать бинарники без скачивания его из npm, существует возможность это сделать через вызов `npx --no-install ...`:

```sh
# Применить конфигурацию lefthook:
npx --no-install lefthook install

# Вызов prettier, для того чтобы отформатировать только js и jsx файлы:
npx --no-install prettier --write "./**/*.{js,jsx}" --no-error-on-unmatched-pattern --cache

# Вызов eslint, для того чтобы проверить только js и jsx файлы:
npx --no-install eslint "**/*.{js,jsx}"
```

Таким образом можно гибко настраивать поведение линтеров для вашего проекта, если по какой-то причине стандартная конфигурация вам не подходит.

## Дебаг

Если нужно увидеть в консоли чему именно соответствует алиас в cli-утилите, нужно запустить arui-presets-lint с флагом --echo, например:

```sh
yarn arui-presets-lint --echo format
# >> prettier --experimental-cli --write "./**/*.{ts,tsx,js,jsx,mjs,mts,cjs,cts,css,json,mjsx,cjsx,mtsx,ctsx}" --no-error-on-unmatched-pattern --cache
```

Если нужно посмотреть, какой именно конфиг применяется в текущем проекте:

```sh
# eslint:
npx --no-install eslint --print-config file.tsx > eslintconfig.json

# eslint в удобном ui-инспекторе:
npx @eslint/config-inspector@latest

# stylelint:
npx --no-install stylelint --print-config file.css > stylelintconfig.json

# commitlint:
npx --no-install commitlint --print-config > commitlintconfig.txt
```

## Настройка IDE:

1. Включить ESLint
    - [Расширение для VS Code](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint)
    - [Инструкция для Webstorm](https://www.jetbrains.com/help/webstorm/eslint.html#ws_js_eslint_activate)
2. Включить Stylelint
    - [Расширение для VS Code](https://marketplace.visualstudio.com/items?itemName=stylelint.vscode-stylelint)
    - [Инструкция для Webstorm](https://www.jetbrains.com/help/webstorm/using-stylelint-code-quality-tool.html#ws_stylelint_configure)
3. Включить Prettier
    - [Расширение для VS Code](https://marketplace.visualstudio.com/items?itemName=esbenp.prettier-vscode)
    - [Инструкция для Webstorm](https://prettier.io/docs/en/webstorm.html)
