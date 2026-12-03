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

### Автофиксы

`use-vars`, `use-mixins` и `do-not-use-old-vars` поддерживают `--fix`. Автофикс учитывает комментарии отключения правил (`stylelint-disable` и другие).

У `do-not-use-old-vars` автоматически заменяются только токены с однозначной заменой; для остальных правило просит согласовать замену с дизайнером. Stylelint считает исправимыми все предупреждения правила, которое поддерживает автофикс, поэтому такие предупреждения тоже попадают в строку `potentially fixable with the "--fix" option`, хотя `--fix` их не исправит.
