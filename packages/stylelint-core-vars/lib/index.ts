import { type Declaration, type Root, type Rule as PostcssRule } from 'postcss';
import stylelint from 'stylelint';

import {
    colorsSet,
    findOldVars,
    findTypographyMixins,
    findVars,
    type MixinDef,
    type MixinPropsMap,
    type SubstitutionResult,
    toOneLine,
    toOneLineWithPositions,
    VARS_AVAILABLE,
} from './utils.js';

export const RULE_USE_VARS = 'stylelint-core-vars/use-vars';
export const RULE_USE_ONE_OF_VARS = 'stylelint-core-vars/use-one-of-vars';
export const RULE_USE_MIXINS = 'stylelint-core-vars/use-mixins';
export const RULE_USE_ONE_OF_MIXINS = 'stylelint-core-vars/use-one-of-mixins';
export const RULE_DO_NOT_USE_DARK_COLORS = 'stylelint-core-vars/do-not-use-dark-colors';
export const RULE_DO_NOT_USE_OLD_VARS = 'stylelint-core-vars/do-not-use-old-vars';

type RuleName =
    | typeof RULE_USE_VARS
    | typeof RULE_USE_ONE_OF_VARS
    | typeof RULE_USE_MIXINS
    | typeof RULE_USE_ONE_OF_MIXINS
    | typeof RULE_DO_NOT_USE_DARK_COLORS
    | typeof RULE_DO_NOT_USE_OLD_VARS;

// stylelint.RuleMessage сужает аргументы до примитивов; наши rule'ы передают
// массивы, поэтому оборачиваем ruleMessages с сохранением исходных сигнатур.
type AnyMessage = string | ((...args: never[]) => string);
const typedRuleMessages = <T extends Record<string, AnyMessage>>(ruleName: string, msgs: T): T =>
    stylelint.utils.ruleMessages(ruleName, msgs);

export const messages = {
    [RULE_USE_VARS]: typedRuleMessages(RULE_USE_VARS, {
        expected: (variable: string | string[], value: string) =>
            `Use variable 'var(${String(variable)})' instead of plain value '${value}'`,
    }),
    [RULE_USE_ONE_OF_VARS]: typedRuleMessages(RULE_USE_ONE_OF_VARS, {
        expected: (variables: string[], value: string) => {
            const variablesPart = variables.map((v) => `var(${v})`).join('\n');

            return `Use variables instead of plain value '${value}':\n${variablesPart}\n`;
        },
    }),
    [RULE_DO_NOT_USE_OLD_VARS]: typedRuleMessages(RULE_DO_NOT_USE_OLD_VARS, {
        expected: (variables: string[], value: string | string[], fixable = true) => {
            const valueStr = String(value);
            if (!variables.length) {
                return `Ask you designer how to replace old token '${valueStr}'`;
            }

            const startMsg = fixable ? 'Use' : 'Cant find proper token, but you can use';

            if (variables.length === 1) {
                return `${startMsg} variable 'var(${variables[0]})' instead of old '${valueStr}'`;
            }

            const variablesPart = variables.map((v) => `var(${v})`).join('\n');

            return `${startMsg} one of new variables instead of old '${valueStr}':\n${variablesPart}\n`;
        },
    }),
    [RULE_USE_MIXINS]: typedRuleMessages(RULE_USE_MIXINS, {
        expected: ([mixin]: Array<{ name: string }>) =>
            `Use mixin '${mixin.name}' instead of plain values`,
    }),
    [RULE_USE_ONE_OF_MIXINS]: typedRuleMessages(RULE_USE_ONE_OF_MIXINS, {
        expected: (foundMixins: MixinDef[]) => {
            const mixinsPart = foundMixins
                .map(({ name, props }) => `${name} (${Object.values(props).join('|')})`)
                .join('\n');
            return `Use mixins instead of plain values:\n${mixinsPart}\n`;
        },
    }),
    [RULE_DO_NOT_USE_DARK_COLORS]: typedRuleMessages(RULE_DO_NOT_USE_DARK_COLORS, {
        expected: () => 'Do not use dark colors directly. Only light and static colors are allowed',
    }),
};

const replaceValue = (value: string, substitution: SubstitutionResult): string =>
    `${value.slice(0, substitution.index)}${substitution.fixedValue}${value.slice(substitution.index + substitution.value.length)}`;

const applyFixes = (decl: Declaration, value: string, fixes: SubstitutionResult[]): void => {
    // Меняем значение после всех вызовов report, чтобы сохранить позиции диагностики.
    if (fixes.length > 0) {
        decl.value = fixes
            .toSorted((left, right) => right.index - left.index)
            .reduce(replaceValue, value);
    }
};

// PostCSS хранит комментарии между частями значения отдельно от decl.value.
const getRawValue = (decl: Declaration): string =>
    decl.raws.value?.value === decl.value ? decl.raws.value.raw : decl.value;

const checkVars = (
    decl: Declaration,
    result: stylelint.PostcssResult,
    ruleName: typeof RULE_USE_VARS | typeof RULE_USE_ONE_OF_VARS,
    options: { allowNumericValues?: boolean } = {},
): void => {
    const { prop, raws } = decl;

    const reportFixable = ruleName === RULE_USE_VARS;
    const rawValue = getRawValue(decl);
    const { value: originalValue, positions } = toOneLineWithPositions(rawValue);
    const fixes: SubstitutionResult[] = [];
    let value = originalValue;
    let substitution: SubstitutionResult | undefined;

    const previousValues: Array<SubstitutionResult & { diff: number }> = [];

    while ((substitution = findVars(value, prop, options))) {
        value = replaceValue(value, substitution);

        const originalValueIndex = previousValues.reduce(
            (acc, sub) => (acc >= sub.index + sub.fixedValue.length ? acc - sub.diff : acc),
            substitution.index,
        );

        if (substitution.fixable === reportFixable) {
            // Границы совпадения в исходном значении - с переносами строк и комментариями
            const start = positions[originalValueIndex];
            const end = positions[originalValueIndex + substitution.value.length - 1] + 1;
            const index = start + prop.length + (raws.between?.length ?? 0);
            const rawSubstitution = {
                ...substitution,
                index: start,
                value: rawValue.slice(start, end),
            };

            stylelint.utils.report({
                result,
                ruleName,
                message: messages[ruleName].expected(substitution.variables, substitution.value),
                node: decl,
                index,
                endIndex: index + rawSubstitution.value.length,
                // Не исправляем совпадение с комментарием внутри: замена удалила бы комментарий
                fix:
                    substitution.fixable && !rawSubstitution.value.includes('/*')
                        ? () => {
                              fixes.push(rawSubstitution);
                          }
                        : undefined,
            });
        }

        previousValues.unshift({
            ...substitution,
            diff: substitution.fixedValue.length - substitution.value.length,
        });
    }

    applyFixes(decl, rawValue, fixes);
};

const checkOldVars = (decl: Declaration, result: stylelint.PostcssResult): void => {
    const value = getRawValue(decl);
    const fixes: SubstitutionResult[] = [];
    for (const substitution of findOldVars(value, decl.prop)) {
        const index = substitution.index + decl.prop.length + (decl.raws.between?.length ?? 0);

        stylelint.utils.report({
            result,
            ruleName: RULE_DO_NOT_USE_OLD_VARS,
            message: messages[RULE_DO_NOT_USE_OLD_VARS].expected(
                substitution.variables,
                substitution.value,
                substitution.fixable,
            ),
            node: decl,
            index,
            endIndex: index + substitution.value.length,
            fix: substitution.fixable
                ? () => {
                      fixes.push(substitution);
                  }
                : undefined,
        });
    }

    applyFixes(decl, value, fixes);
};

const checkTypography = (
    rule: PostcssRule,
    result: stylelint.PostcssResult,
    ruleName: typeof RULE_USE_MIXINS | typeof RULE_USE_ONE_OF_MIXINS,
): void => {
    const typographyProps = (rule.nodes ?? []).reduce<MixinPropsMap>((acc, node) => {
        if (
            node.type === 'decl' &&
            ['font-size', 'line-height', 'font-weight'].includes(node.prop)
        ) {
            acc[node.prop] = node.value;
        }
        return acc;
    }, {});

    const hasTypography = 'font-size' in typographyProps;
    if (!hasTypography) {
        return;
    }

    const foundMixins = findTypographyMixins(typographyProps);

    if (!foundMixins?.length) {
        return;
    }

    const exactMixin = foundMixins.length === 1;

    if (exactMixin !== (ruleName === RULE_USE_MIXINS)) {
        return;
    }

    stylelint.utils.report({
        result,
        ruleName,
        message: messages[ruleName].expected(foundMixins),
        node: rule,
        word: 'font-size',
        fix: exactMixin
            ? () => {
                  const { name, props } = foundMixins[0];
                  const before = (rule.nodes?.[0] as Declaration | undefined)?.raws.before ?? '';

                  rule.walkDecls((decl) => {
                      if (decl.prop in props) {
                          decl.remove();
                      }
                  });

                  rule.prepend(`${before}@mixin ${name};\n`);
              }
            : undefined,
    });
};

const checkDarkColorsUsage = (decl: Declaration, result: stylelint.PostcssResult): void => {
    const { prop, raws } = decl;

    const value = toOneLine(decl.value);

    const matches = /--color-dark-[\w-]+/.exec(value);

    if (matches && colorsSet.has(matches[0])) {
        const [match] = matches;
        const index = prop.length + (raws.between?.length ?? 0) + decl.value.indexOf(match);
        const endIndex = index + match.length;

        stylelint.utils.report({
            result,
            ruleName: RULE_DO_NOT_USE_DARK_COLORS,
            message: messages[RULE_DO_NOT_USE_DARK_COLORS].expected(),
            node: decl,
            word: value,
            index,
            endIndex,
        });
    }
};

// stylelint.Rule = function & { ruleName, messages }. Хелпер навешивает
// нужные поля на rule-функцию и приводит к ожидаемому типу.
const makeRule = <P, S>(
    ruleName: RuleName,
    fn: (
        primaryOption: P,
        secondaryOptions: S,
    ) => (root: Root, result: stylelint.PostcssResult) => void,
): stylelint.Rule<P, S> =>
    Object.assign(fn, {
        ruleName,
        messages: messages[ruleName] as unknown as stylelint.RuleMessages,
        meta: {
            url: 'https://github.com/core-ds/arui-presets-lint/tree/master/packages/stylelint-core-vars',
            fixable:
                ruleName === RULE_USE_VARS ||
                ruleName === RULE_DO_NOT_USE_OLD_VARS ||
                ruleName === RULE_USE_MIXINS,
        },
    });

export default [
    stylelint.createPlugin(
        RULE_USE_VARS,
        makeRule<boolean, { allowNumericValues?: boolean } | undefined>(
            RULE_USE_VARS,
            (enabled, config) => {
                if (!enabled || !VARS_AVAILABLE) {
                    return () => {};
                }

                const allowNumericValues = config?.allowNumericValues || false;

                return (root, result) => {
                    root.walkDecls((decl) => {
                        checkVars(decl, result, RULE_USE_VARS, { allowNumericValues });
                    });
                };
            },
        ),
    ),
    stylelint.createPlugin(
        RULE_USE_ONE_OF_VARS,
        makeRule<boolean, { allowNumericValues?: boolean } | undefined>(
            RULE_USE_ONE_OF_VARS,
            (enabled, config) => {
                if (!enabled || !VARS_AVAILABLE) {
                    return () => {};
                }

                const allowNumericValues = config?.allowNumericValues || false;

                return (root, result) => {
                    root.walkDecls((decl) => {
                        checkVars(decl, result, RULE_USE_ONE_OF_VARS, { allowNumericValues });
                    });
                };
            },
        ),
    ),
    stylelint.createPlugin(
        RULE_DO_NOT_USE_OLD_VARS,
        makeRule<boolean, undefined>(RULE_DO_NOT_USE_OLD_VARS, (enabled) => {
            if (!enabled || !VARS_AVAILABLE) {
                return () => {};
            }

            return (root, result) => {
                root.walkDecls((decl) => {
                    checkOldVars(decl, result);
                });
            };
        }),
    ),
    stylelint.createPlugin(
        RULE_USE_MIXINS,
        makeRule<boolean, undefined>(RULE_USE_MIXINS, (enabled) => {
            if (!enabled || !VARS_AVAILABLE) {
                return () => {};
            }

            return (root, result) => {
                root.walkRules((rule) => {
                    checkTypography(rule, result, RULE_USE_MIXINS);
                });
            };
        }),
    ),
    stylelint.createPlugin(
        RULE_USE_ONE_OF_MIXINS,
        makeRule<boolean, undefined>(RULE_USE_ONE_OF_MIXINS, (enabled) => {
            if (!enabled || !VARS_AVAILABLE) {
                return () => {};
            }

            return (root, result) => {
                root.walkRules((rule) => {
                    checkTypography(rule, result, RULE_USE_ONE_OF_MIXINS);
                });
            };
        }),
    ),
    stylelint.createPlugin(
        RULE_DO_NOT_USE_DARK_COLORS,
        makeRule<boolean, undefined>(RULE_DO_NOT_USE_DARK_COLORS, (enabled) => {
            if (!enabled || !VARS_AVAILABLE) {
                return () => {};
            }

            return (root, result) => {
                root.walkDecls((decl) => {
                    checkDarkColorsUsage(decl, result);
                });
            };
        }),
    ),
];
