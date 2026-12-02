# stylelint-core-vars

## 3.1.0-snapshot-02bd56770f2231d1cba5a1c79b0c912c774ea874

### Minor Changes

- [#228](https://github.com/core-ds/arui-presets-lint/pull/228) [`c20f303`](https://github.com/core-ds/arui-presets-lint/commit/c20f3036ac7dddc99bd028cc168d77a1ceff2636) Thanks [@kiskv](https://github.com/kiskv)! - - Добавлена поддержка Stylelint 18.
    - Автофиксы учитывают комментарии отключения правил и сохраняют комментарии внутри значений.
    - Предупреждения в многострочных значениях указывают на правильную строку.
    - Для отступов и скруглений предлагаются актуальные токены, если старые помечены как устаревшие.

## 3.0.1

### Patch Changes

- [#225](https://github.com/core-ds/arui-presets-lint/pull/225) [`ee304c5`](https://github.com/core-ds/arui-presets-lint/commit/ee304c5ea428056986a3eacc90b83c751b44f5fc) Thanks [@dmitrbrvsk](https://github.com/dmitrbrvsk)! - исправлены поиск и автофикс устаревших CSS токенов в составных значениях

## 3.0.0

### Major Changes

- [#120](https://github.com/core-ds/arui-presets-lint/pull/120) [`b6cbb1a`](https://github.com/core-ds/arui-presets-lint/commit/b6cbb1a87847682cecd1c7a73809020f17f7fb55) Thanks [@kiskv](https://github.com/kiskv)! - Обновление stylelint до 17 версии, минимальная версия node теперь - 20.19.0

## 2.1.1

### Patch Changes

- [#121](https://github.com/core-ds/arui-presets-lint/pull/121) [`b83ff31`](https://github.com/core-ds/arui-presets-lint/commit/b83ff31f78483f79dcb263f71e3a2dd5a92b5c15) Thanks [@kiskv](https://github.com/kiskv)! - Фикс попадания зависимости с версией 'workspace:\*' в релизный пакет

## 2.1.0

### Minor Changes

- [#118](https://github.com/core-ds/arui-presets-lint/pull/118) [`1057d60`](https://github.com/core-ds/arui-presets-lint/commit/1057d601f36fb1f06f70741f0f15b49aa1ed3c98) Thanks [@kiskv](https://github.com/kiskv)! - Библиотека переписана на typescript и перенесена в монорепозиторий

## 2.0.0

### Major Changes

- [#12](https://github.com/core-ds/stylelint-core-vars/pull/12) [`42f7125`](https://github.com/core-ds/stylelint-core-vars/commit/42f7125ff2feb3b90bb685c1d91b053e74618d19) Thanks [@hextion](https://github.com/hextion)! - Добавлена поддержка [`stylelint@16`](https://github.com/stylelint/stylelint/blob/5d642e9c9b6b8c7a453903350f112f991cdd9430/docs/migration-guide/to-16.md)

    Пакет переведен на `esm` модули

## 1.7.2

### Patch Changes

- [#6](https://github.com/core-ds/stylelint-core-vars/pull/6) [`d02a5c5`](https://github.com/core-ds/stylelint-core-vars/commit/d02a5c51acba50165669aefc1cc7b7886246d3ab) Thanks [@hextion](https://github.com/hextion)! - Добавлена поддержка `@alfalab/core-components` 49 версии и выше

    Добавлена поддержка `node.js` 24 версии

## [1.7.1](https://github.com/core-ds/stylelint-core-vars/compare/v1.7.0...v1.7.1) (2024-11-28)

### Bug Fixes

- **utils:** fix project root path definition ([ae8bd73](https://github.com/core-ds/stylelint-core-vars/commit/ae8bd732db71fc70405237294e789123c1e3ce07))

# [1.7.0](https://github.com/core-ds/stylelint-core-vars/compare/v1.6.0...v1.7.0) (2024-07-05)

### Features

- add git hooks, prettier, lint-staged, commitlint ([2571ebf](https://github.com/core-ds/stylelint-core-vars/commit/2571ebfe9820750b301984b7a32c0f0833e663db))
- bump dependecies ([39bc322](https://github.com/core-ds/stylelint-core-vars/commit/39bc32255c322a88a1c1ff248bf0c3fc2f88f30d))
- bump dependencies ([9c82766](https://github.com/core-ds/stylelint-core-vars/commit/9c82766a1502a2d80c0c076873407f69e7658deb))
- bump yarn to 4.3.1 ([2d36bf4](https://github.com/core-ds/stylelint-core-vars/commit/2d36bf4ec3b63fd70ec23f6ce8cf14dc108b257a))
- **ci:** add ci configs ([65f6996](https://github.com/core-ds/stylelint-core-vars/commit/65f69963e036b51adb7495a5d8218ab639b0f016))
- move plugin to lib folder, tests to test folder ([d214494](https://github.com/core-ds/stylelint-core-vars/commit/d214494db42e3804030321a3fbf238db31b568d0))
