import {
    isTokenComment,
    isTokenFunction,
    isTokenIdent,
    isTokenWhitespace,
    tokenize,
} from '@csstools/css-tokenizer';
import { type Root } from 'postcss';

type VarReference = {
    name: string;
    raw: string;
    sourceIndex: number;
    sourceEndIndex: number;
};

export function findVarReferences(cssValue: string, { matchCase = false } = {}): VarReference[] {
    if (!cssValue.includes('--') && !cssValue.includes('\\')) {
        return [];
    }

    const references: VarReference[] = [];
    let afterVar = false;

    for (const token of tokenize({ css: cssValue })) {
        if (afterVar) {
            if (isTokenWhitespace(token) || isTokenComment(token)) {
                continue;
            }

            if (isTokenIdent(token) && token[4].value.startsWith('--')) {
                const [, raw, start, end, { value: name }] = token;
                references.push({ name, raw, sourceIndex: start, sourceEndIndex: end + 1 });
            }
        }

        afterVar =
            isTokenFunction(token) &&
            (matchCase ? token[1] === 'var(' : token[4].value.toLowerCase() === 'var');
    }

    return references;
}

export function collectCustomProperties(root: Root, names: Set<string>): void {
    const addName = (raw: string): void => {
        const token = tokenize({ css: raw }).find(
            (item) => !isTokenWhitespace(item) && !isTokenComment(item),
        );

        if (isTokenIdent(token) && token[4].value.startsWith('--')) {
            names.add(token[4].value);
        }
    };

    root.walkDecls(({ prop }) => {
        if (prop.startsWith('--') || prop.includes('\\')) {
            addName(prop);
        }
    });
    root.walkAtRules(/^property$/i, ({ params }) => {
        addName(params);
    });
}
