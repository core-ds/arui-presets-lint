import { applySetup } from './setup/files.js';
import { planSetup } from './setup/plan.js';
import { isRecord, type Manifest } from './setup/types.js';

export { applySetup, planSetup };
export type SetupPlan = Awaited<ReturnType<typeof planSetup>>;

function summarizeSetup(plan: SetupPlan): string {
    if (plan.edits.length === 0) {
        return 'Изменения не требуются.';
    }

    const lines = ['Настройка линтеров завершена.'];

    for (const { file, before, after } of plan.edits) {
        lines.push(`${before === null ? 'Создан' : 'Обновлен'} ${file}.`);

        if (file !== 'package.json' || before === null) {
            continue;
        }

        const original = JSON.parse(before) as Manifest;
        const updated = JSON.parse(after) as Manifest;
        const originalScripts = isRecord(original.scripts) ? original.scripts : {};
        const updatedScripts = isRecord(updated.scripts) ? updated.scripts : {};
        const commands = Object.keys(updatedScripts).filter(
            (name) => originalScripts[name] === undefined,
        );
        const settings = Object.keys(updated).filter(
            (key) => key !== 'scripts' && original[key] === undefined,
        );

        if (settings.length > 0) {
            lines.push(`Добавлены настройки: ${settings.join(', ')}.`);
        }
        if (commands.length > 0) {
            lines.push(`Добавлены команды: ${commands.join(', ')}.`);
        }
    }

    return lines.join('\n');
}

export async function setupProject(cwd: string, args: string[]) {
    if (args.some((arg) => arg !== '--json')) {
        throw new Error('init принимает только --json.');
    }

    const plan: SetupPlan = await planSetup(cwd);
    await applySetup(cwd, plan);

    if (args.includes('--json')) {
        console.log(JSON.stringify(plan, null, 2));

        return;
    }

    console.log(summarizeSetup(plan));

    if (plan.warnings.length > 0) {
        console.log('\nОбратите внимание:');
    }
    for (const warning of plan.warnings) {
        console.log(`- ${warning}`);
    }

    console.log('\nПроверить проект: yarn lint:check');
}
