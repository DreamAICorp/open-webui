import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CLIS, ORIGINS, REASONS, STATES } from './cli-sessions';

const root = join(__dirname, '../../..');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const folder = 'src/lib/components/cli-sessions';
const sources = [
	...readdirSync(join(root, folder)).map((f) => `${folder}/${f}`),
	'src/routes/(app)/sessions-cli/+page.svelte',
	'src/lib/integrations/cli-sessions.ts'
];

test('every text of the CLI sessions view is translated in French', () => {
	const french = JSON.parse(read('src/lib/i18n/locales/fr-FR/translation.json'));
	const keys = sources.flatMap((f) =>
		[...read(f).matchAll(/\$i18n\s*\.t\(\s*'((?:[^'\\]|\\.)+)'/g)].map((m) => m[1])
	);
	keys.push(...Object.values(REASONS), ...Object.values(STATES).map((s) => s.label));
	expect(keys.length).toBeGreaterThan(30);
	expect(keys.filter((k) => !french[k])).toEqual([]);
});

test('the view follows the stream of AI Connections: no polling, no client of its own, no CLI', () => {
	for (const file of sources) {
		expect(read(file), file).not.toMatch(
			/setInterval|EventSource|child_process|\bspawn\(|new WebSocket/
		);
	}
	expect(read('src/lib/integrations/cli-sessions.ts')).toContain('/v1/client.js');
	expect(Object.keys(CLIS)).toEqual(['claude', 'opencode']);
	expect(ORIGINS['open-webui']).toBe('Open WebUI');
});
