---
'arui-presets-lint': major
---

- ESLint и Execa обновлены до 10.
- Stylelint обновлён до 18. Удалено ограничение числа деклараций в однострочном блоке.
- В Stylelint-пресете включено правило `value-no-invalid`.
- eslint-plugin-unicorn обновлён до 80.
- Отключено правило `unicorn/prefer-ternary`.
- Secretlint обновлён до 14, рекомендуемые правила встроены.
- `@eslint/markdown` обновлён до 9.
- Markdown проверяется в режиме GFM.
- React и Hooks переведены на `eslint-plugin-react-x`.
- `eslint-plugin-jsx-a11y` заменён на `eslint-plugin-jsx-a11y-x`.
- В CLI и Lefthook включён многопоточный запуск ESLint.
- Добавлены команды `lint` и `lint:sequential` для стандартных проверок с переопределением команд через `package.json` проекта.
- На pre-push проверка форматирования запускается параллельно с линтерами.
- Требуется Node.js `^22.22.2 || ^24.15.0 || >=26.0.0`.
