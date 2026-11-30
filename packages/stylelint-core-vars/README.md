# stylelint-core-vars

[![NPM Version](https://img.shields.io/npm/v/@alfalab/stylelint-core-vars.svg)](https://www.npmjs.com/package/@alfalab/stylelint-core-vars)

[Stylelint](http://stylelint.io) плагин, проверяющий использование [дизайн-токенов](https://github.com/alfa-laboratory/core-components/tree/master/packages/vars/src)

## Установка

```sh
yarn add --dev stylelint @alfalab/stylelint-core-vars
```

или

```sh
npm install --save-dev stylelint @alfalab/stylelint-core-vars
```

## Использование

Добавьте в свой stylelint конфиг:

```jsonc
{
  "plugins": [
    "@alfalab/stylelint-core-vars"
  ],
  "rules": {
      "stylelint-core-vars/use-vars": [
        true,
        {
            "allowNumericValues": true
        }
    ],
      "stylelint-core-vars/use-mixins": true,
      "stylelint-core-vars/use-one-of-vars": [
          true,
          {
              "severity": "warning"
          }
      ],
      "stylelint-core-vars/use-one-of-mixins": [
          true,
          {
              "severity": "warning"
          }
      ],
      "stylelint-core-vars/do-not-use-dark-colors": [
          true,
          {
              "severity": "warning"
          }
      ],
      "stylelint-core-vars/do-not-use-old-vars": [
          true,
          {
              "severity": "warning"
          }
      ],
  },
}
```

### Проверка имен токенов

Пресет `arui-presets-lint/stylelint` включает правило `stylelint-core-vars/no-unknown-tokens`
с уровнем `warning`. При отдельном подключении плагина добавьте
`"stylelint-core-vars/no-unknown-tokens": true` в `rules`.

Правило проверяет ссылки `var()` с префиксами `--gap-`, `--shadow-`, `--border-radius-`,
`--color-` и `--font-family-` по токенам Core Components и официальных тем, доступных из
каталога проверяемого файла.
Для `var(--gap-xss)` оно предложит `--gap-xs`. Подсказки применяются вручную.

Правило учитывает переменные и регистрации `@property` из текущего файла. Если общие
переменные объявлены в других файлах, добавьте их в настройку Stylelint
[`referenceFiles`](https://stylelint.io/user-guide/configure/#referencefiles).
