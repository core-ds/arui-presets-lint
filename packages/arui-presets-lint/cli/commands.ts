const prettierParams =
    '"./**/*.{ts,tsx,js,jsx,mjs,mts,cjs,cts,css,json,mjsx,cjsx,mtsx,ctsx}" --no-error-on-unmatched-pattern --cache';
const cacheFolder = './node_modules/.cache';

export const commands = {
    styles: {
        label: 'stylelint',
        projectScript: 'lint:styles',
        command: `stylelint "**/*.css" --allow-empty-input --ignore-path .gitignore --ignore-path .stylelintignore --cache --cache-location="${cacheFolder}/stylelint/.stylelintcache"`,
    },
    scripts: {
        label: 'eslint',
        projectScript: 'lint:scripts',
        command: 'eslint . --concurrency auto',
    },
    format: { label: 'prettier', command: `prettier --experimental-cli --write ${prettierParams}` },
    'format:check': {
        label: 'prettier',
        projectScript: 'format:check',
        command: `prettier --experimental-cli --check ${prettierParams}`,
    },
    knip: {
        label: 'knip',
        projectScript: 'lint:unused',
        command: `knip --no-config-hints --cache --cache-location="${cacheFolder}/knip"`,
    },
    secretlint: {
        label: 'secretlint',
        projectScript: 'lint:secrets',
        command: 'secretlint "**/*"',
    },
} as const;
