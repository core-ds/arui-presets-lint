import { distance } from 'fastest-levenshtein';
import { type Root } from 'postcss';
import stylelint from 'stylelint';

import { collectCustomProperties, findVarReferences } from './css-variables.js';
import oldNewMap from './old-new-map.js';
import { loadDesignTokenNames } from './utils.js';

export const RULE_NO_UNKNOWN_TOKENS = 'stylelint-core-vars/no-unknown-tokens';

const tokenPattern = /^(--(?:border-radius|color|font-family|gap|shadow)-)[\w-]+$/i;
const messages = stylelint.utils.ruleMessages(RULE_NO_UNKNOWN_TOKENS, {
    rejected: (name: string, suggestions: string) =>
        suggestions
            ? `Неизвестный токен дизайн-системы '${name}'. Возможно, подойдет ${suggestions}.`
            : `Неизвестный токен дизайн-системы '${name}'`,
});

function findSuggestions(name: string, prefix: string, tokens: ReadonlySet<string>): string[] {
    let minDistance = 2;
    const suggestions: string[] = [];

    for (const token of tokens) {
        if (!token.startsWith(prefix)) {
            continue;
        }

        const tokenDistance = distance(name, token);

        if (tokenDistance < minDistance) {
            minDistance = tokenDistance;
            suggestions.length = 0;
        }

        if (tokenDistance === minDistance) {
            suggestions.push(token);
        }
    }

    return suggestions.toSorted().slice(0, 3);
}

const rule: stylelint.Rule<boolean, undefined> = Object.assign(
    (enabled: boolean) => (root: Root, result: stylelint.PostcssResult) => {
        if (!enabled) {
            return;
        }

        const tokens = loadDesignTokenNames(root.source?.input.file);
        if (!tokens) {
            return;
        }

        const declared = new Set<string>();
        // В ранних версиях Stylelint 17 еще нет referenceFiles.
        const { referenceRoots = [] } = result.stylelint;

        for (const source of [root, ...referenceRoots]) {
            collectCustomProperties(source, declared);
        }

        root.walkDecls((decl) => {
            // Сохраняем комментарии внутри значения для точной позиции токена.
            const { prop, raws, value } = decl;
            const sourceValue = raws.value?.value === value ? raws.value.raw : value;

            for (const token of findVarReferences(sourceValue)) {
                const { name } = token;
                const prefix = tokenPattern.exec(name)?.[1];

                if (
                    !prefix ||
                    tokens.has(name) ||
                    declared.has(name) ||
                    Object.hasOwn(oldNewMap, name)
                ) {
                    continue;
                }

                const suggestions = findSuggestions(
                    name.toLowerCase(),
                    prefix.toLowerCase(),
                    tokens,
                );
                const valueIndex = prop.length + (raws.between?.length ?? 0);

                stylelint.utils.report({
                    result,
                    ruleName: RULE_NO_UNKNOWN_TOKENS,
                    message: messages.rejected,
                    messageArgs: [
                        name,
                        suggestions.map((suggestion) => `'${suggestion}'`).join(', '),
                    ],
                    node: decl,
                    index: valueIndex + token.sourceIndex,
                    endIndex: valueIndex + token.sourceEndIndex,
                });
            }
        });
    },
    { ruleName: RULE_NO_UNKNOWN_TOKENS, messages },
);

export default stylelint.createPlugin(RULE_NO_UNKNOWN_TOKENS, rule);
