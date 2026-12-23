// The sessions of every CLI, as AI Connections gives them. The client is served by AI Connections itself: no copy here.
const BASE = '/cockpit-sessions/v1/agent-host';

export type Capability = { allowed: boolean; code?: string; reason?: string };
export type Question = {
	question: string;
	header?: string;
	options?: { label: string; description?: string }[];
	multiSelect?: boolean;
	multiple?: boolean;
};
export type SessionRequest = {
	id: string;
	kind: 'permission' | 'question';
	at: number;
	data: { tool?: string; detail?: string; questions?: Question[] };
};
export type CliSession = {
	id: string;
	cli: string;
	state: string;
	origin: string;
	startedAt: number;
	updatedAt: number;
	lastSeq: number;
	confidential: boolean;
	capabilities: { write: Capability; stop: Capability; answer: Capability };
	title?: string | null;
	project?: string | null;
	cwd?: string | null;
	link?: string | null;
	queued?: number;
	requests?: SessionRequest[];
};
export type SessionEvent = {
	cursor: number;
	sessionId: string;
	seq: number;
	type: string;
	data: Record<string, any>;
	at: number;
};
export type LaunchRequest = {
	cli: string;
	cwd: string;
	prompt: string;
	title?: string;
	model?: string;
};
export type Answer = {
	allow: boolean;
	answers?: Record<string, string | string[]>;
	message?: string;
};
export type CliSessionsClient = {
	info: () => { clis: string[]; rights: string[] };
	history: (id: string) => Promise<SessionEvent[]>;
	launch: (request: LaunchRequest, key?: string) => Promise<CliSession>;
	send: (id: string, text: string, key?: string) => Promise<unknown>;
	stop: (id: string) => Promise<CliSession>;
	answer: (requestId: string, answer: Answer) => Promise<unknown>;
	newKey: () => string;
	close: () => void;
};
type Handlers = {
	onChange: (sessions: CliSession[]) => void;
	onEvent: (event: SessionEvent) => void;
	onOnline: (online: boolean) => void;
};

export const connectCliSessions = async (handlers: Handlers): Promise<CliSessionsClient> => {
	const { cliSessions } = await import(/* @vite-ignore */ `${BASE}/v1/client.js`);
	return cliSessions({
		base: BASE,
		headers: () => ({ authorization: `Bearer ${localStorage.token}` }),
		...handlers
	});
};

/** Keys of the translations; an unknown code falls back on the words of the service. */
export const REASONS: Record<string, string> = {
	CONFIDENTIAL: 'Confidential session: only its state is visible here.',
	STARTED_BEFORE:
		'This session started before tracking was installed. Open it in Claude to write to it.',
	ENDED: 'This session has ended.',
	DELETED: 'This session was deleted.',
	OPEN_ELSEWHERE: 'Open in another application: stop it there.',
	ANSWER_THERE: 'Answer in the application where it was started.',
	OFFLINE: 'The OpenCode server does not answer.',
	NOTHING_RUNNING: 'No reply is being written.'
};
export const STATES: Record<string, { label: string; badge: string }> = {
	starting: { label: 'Starting', badge: 'info' },
	working: { label: 'Working', badge: 'info' },
	waiting: { label: 'Waiting for you', badge: 'warning' },
	idle: { label: 'Ready', badge: 'success' },
	ended: { label: 'Ended', badge: 'muted' }
};
export const ORIGINS: Record<string, string> = {
	'open-webui': 'Open WebUI',
	vam: 'VAM',
	cockpit: 'Cockpit',
	desktop: 'Desktop app',
	terminal: 'Terminal',
	opencode: 'OpenCode'
};
export const CLIS: Record<string, string> = { claude: 'Claude Code', opencode: 'OpenCode' };
