# Гид по миграции на arui-presets-lint@12 с 11

[Обновляетесь с 9/10 на 11?](https://github.com/core-ds/arui-presets-lint/blob/arui-presets-lint%4011.4.0/packages/arui-presets-lint/MIGRATION_GUIDE.md)

## 1. Обновите Node.js

Локально и в CI используйте Node.js **22.22.2+ в ветке 22**, **24.15.0+ в ветке 24** или **26.0.0+**.

## 2. Обновите зависимости

```sh
yarn add -D arui-presets-lint@latest
```

Замените ручной запуск проверок пресета в скрипте `lint` на
[`arui-presets-lint lint`](./README.md#запуск-линтеров-в-cli). Для последовательного запуска
используйте `arui-presets-lint lint:sequential`. Обе команды учитывают переопределения
в `package.json`, например `lint:scripts` с дополнительными флагами ESLint.
Дополнительные проверки, например `tsc --noEmit`, оставьте в скрипте проекта.

Если `eslint` закреплён в проекте отдельно, обновите его до 10.x. Дополнительные ESLint-плагины
обновите до версий с поддержкой ESLint 10.

Если `@secretlint/secretlint-rule-preset-recommend` установлен отдельно, удалите его:
в Secretlint 14 рекомендуемые правила встроены. Идентификаторы правил в `.secretlintrc.*` сохраняются.
Если используете `--secretlintrc`, задайте точный путь к файлу с расширением относительно каталога
запуска. Отрицания `!` в `.secretlintignore` больше не отменяют исключения из `.gitignore`:
для проверки таких файлов используйте `--no-gitignore`.

## 3. Замените имена правил

В `eslint.config.*` и комментариях `eslint`, `eslint-disable`, `eslint-disable-next-line`,
`eslint-disable-line`, `eslint-enable` обновите ссылки на правила:

| Было                                      | Стало                                     |
| ----------------------------------------- | ----------------------------------------- |
| `jsx-a11y/*`                              | `jsx-a11y-x/*`                            |
| `react/no-array-index-key`                | `react-x/no-array-index-key`              |
| `react/no-unstable-nested-components`     | `react-x/no-nested-component-definitions` |
| `react/jsx-no-constructed-context-values` | `react-x/no-unstable-context-value`       |
| `react/no-danger`                         | `react-dom/no-dangerously-set-innerhtml`  |
| `react/no-unknown-property`               | `react-dom/no-unknown-property`           |
| `react/jsx-no-target-blank`               | `react-dom/no-unsafe-target-blank`        |
| `react/no-children-prop`                  | `react-jsx/no-children-prop`              |
| `react-hooks/rules-of-hooks`              | `react-x/rules-of-hooks`                  |
| `react-hooks/exhaustive-deps`             | `react-x/exhaustive-deps`                 |
| `react-hooks/void-use-memo`               | `react-x/use-memo`                        |
| Остальные `react-hooks/*`                 | `react-x/*` с тем же именем               |
| `unicorn/no-array-for-each`               | `unicorn/no-for-each`                     |
| `unicorn/no-unused-array-method-return`   | `unicorn/no-unused-builtin-method-return` |
| `unicorn/no-hex-escape`                   | `unicorn/prefer-literal-ascii`            |

Остальные `react/*` замените по [таблице миграции React](https://eslint-react.xyz/docs/migrating-from-eslint-plugin-react).
Удалите переопределения и комментарии отключения правил без аналога, включая
`react/jsx-uses-react`, `react/jsx-uses-vars`, `react/jsx-no-undef`, `react/jsx-no-duplicate-props`,
`react/no-string-refs`, `react/button-has-type`, `jsx-a11y/accessible-emoji`,
`jsx-a11y/label-has-for` и `jsx-a11y/no-onchange`.

Пресет больше не проверяет дублирующиеся пропсы, строковые `ref` и значение `type` у `<button>`:
`react-dom/no-missing-button-type` требует только наличия атрибута. В TSX эти ошибки находит
TypeScript, а в `.jsx` они больше не ловятся. `<button type="reset">` больше не запрещён.

`react-dom/no-render` и `react-dom/no-hydrate` не исправляются автоматически. Заменяя
`ReactDOM.render` вручную, создавайте для контейнера один `createRoot` и вызывайте `render` у него.

`react-dom/no-unsafe-target-blank` проверяет только ссылки со статически известным внешним адресом.
Для `<a href={url} target="_blank">` прежняя проверка `enforceDynamicLinks: 'always'` больше
не выполняется: сохраняйте `rel="noreferrer"` у таких ссылок сами.

Удалите переопределения и комментарии отключения правил без аналога:

- `react-hooks/config`
- `react-hooks/gating`
- `react-hooks/incompatible-library`
- `react-hooks/preserve-manual-memoization`

Проверьте опции перенесённых правил по документации новых правил:
[React](https://eslint-react.xyz/docs/migrating-from-eslint-plugin-react),
[Hooks](https://eslint-react.xyz/docs/migrating-from-eslint-plugin-react-hooks),
[JSX-a11y-x](https://github.com/eslint-community/eslint-plugin-jsx-a11y-x#migrating-from-eslint-plugin-jsx-a11y).

## 4. Перенесите собственные настройки плагинов

- Версию React из `settings.react.version` перенесите в `settings['react-x'].version`.
- Настройки доступности из `settings['jsx-a11y']` перенесите в `settings['jsx-a11y-x']`.
- Настройку `settings['react-hooks'].additionalEffectHooks` перенесите в
  `settings['react-x'].additionalEffectHooks`, задав регулярное выражение строкой с `/`,
  например `'/^(useProjectEffect|useCustomEffect)$/u'`.
- Остальные настройки `settings.react` перенесите по [документации нового анализатора](https://eslint-react.xyz/docs/configuration/configure-analyzer).
- Переопределяйте правила `react-dom/*` в `rules`, используя плагин, зарегистрированный пресетом.

## 5. Обновите конфигурацию под ESLint 10

Если общий конфиг ESLint подключает `arui-presets-lint/eslint` через `require`, переведите его на ESM.

Удалите комментарии `/* eslint-env ... */`, а глобальные переменные из них перенесите в
`languageOptions.globals` в `eslint.config.*`.

В монорепозитории проверьте каждый `eslint.config.*`: ESLint 10 выбирает ближайший к проверяемому
файлу конфиг. Явно подключите в нём общий пресет и общие игноры. Если скрипт должен использовать
один конкретный конфиг, передайте его через `--config`.

Markdown теперь разбирается как GFM, а не CommonMark: таблицы, зачёркивание и автоссылки
понимаются так же, как на GitHub. Если в проекте для `.md` переопределён `language`, уберите
переопределение или укажите `markdown/gfm`: в CommonMark правило `markdown/table-column-count`
из `@eslint/markdown` 9 не работает.

## 6. Обновите настройки Stylelint

Если `stylelint` закреплён отдельно, обновите его до 18.x и проверьте совместимость дополнительных
плагинов. Удалите переопределения и комментарии `stylelint-disable` для правила
`declaration-block-single-line-max-declarations`: оно удалено в Stylelint 18.
Пресет включает новое правило `value-no-invalid`: оно сообщает о некорректных значениях,
например о смешении единиц в `calc(1px + 2)`.
Собственные конфиги и команды сверьте с [гайдом Stylelint 18](https://stylelint.io/migration-guide/to-18/).

## 7. Проверьте переопределения Lefthook

Если вы переопределяете или отключаете `pre-push.commands.check-scripts` / `check-styles`,
отдельно настройте `pre-push.commands.check-format`: проверка Prettier перенесена в неё.

## 8. Проверьте многопоточный запуск ESLint

По умолчанию в CLI (включая `lint:sequential`) и в Lefthook ESLint запускается с `--concurrency auto`.
На больших проектах это ускоряет проверку, на небольших может замедлить — тогда ESLint печатает
предупреждение `ESLintPoorConcurrencyWarning`. В таком случае отключите многопоточность
в скрипте проекта:

```json
{
    "scripts": {
        "lint:scripts": "arui-presets-lint scripts --concurrency off"
    }
}
```

В Lefthook обычно проверяется меньше 50 файлов, и ESLint сам работает в одном потоке.
Подробнее — в разделе про CLI в [README](./README.md).

## 9. Исправьте ошибки и проверьте проект

Запустите `yarn lint` с обновлённым скриптом.

Исправьте новые сообщения ESLint, Unicorn и Stylelint. При необходимости автофикса запустите
`yarn arui-presets-lint scripts --fix` или `yarn arui-presets-lint styles --fix` и проверьте изменения,
в том числе совместимость предлагаемых API с целевыми браузерами и Node.js проекта.
Затем запустите полный линт и тесты проекта.
