<script lang="ts">
	import { getContext, onDestroy, tick } from 'svelte';
	import { toast } from 'svelte-sonner';

	import Badge from '$lib/components/common/Badge.svelte';
	import Button from '$lib/components/common/Button.svelte';
	import Spinner from '$lib/components/common/Spinner.svelte';
	import Textarea from '$lib/components/common/Textarea.svelte';
	import Markdown from '$lib/components/chat/Messages/Markdown.svelte';
	import ArrowLeft from '$lib/components/icons/ArrowLeft.svelte';
	import CliLogo from '$lib/components/icons/CliLogo.svelte';
	import RequestCard from './RequestCard.svelte';
	import {
		CLIS,
		ORIGINS,
		REASONS,
		STATES,
		type Capability,
		type CliSession,
		type CliSessionsClient,
		type SessionEvent
	} from '$lib/integrations/cli-sessions';

	const i18n: any = getContext('i18n');

	export let session: CliSession;
	export let client: CliSessionsClient;
	export let onBack: () => void;

	const SHOWN = ['user', 'assistant', 'tool', 'error', 'message-failed'];
	const PAGE = 100;

	let events: SessionEvent[] = [];
	let early: SessionEvent[] = []; // said while the journal was being read
	let shown = PAGE;
	let loading = true;
	let text = '';
	let key = '';
	let sending = false;
	let stopping = false;
	let destroyed = false;
	let scroller: HTMLElement;

	$: lines = events.filter((e) => SHOWN.includes(e.type) && !e.data.masked);
	$: visible = lines.slice(-shown);
	$: why = (c: Capability) => (c.code && REASONS[c.code] ? $i18n.t(REASONS[c.code]) : c.reason);

	const toEnd = async () => {
		await tick();
		scroller?.scrollTo({ top: scroller.scrollHeight });
	};
	/** Called by the page for every event of this session, in order. */
	export const receive = async (event: SessionEvent) => {
		if (loading) {
			early = [...early, event];
			return;
		}
		if (events.some((e) => e.seq === event.seq)) return;
		const near =
			!scroller || scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
		events = [...events, event];
		if (near) await toEnd();
	};
	/** First opening, and after a cut: the journal is the reference. */
	export const load = async () => {
		if (session.confidential) {
			loading = false;
			return;
		}
		loading = !events.length;
		try {
			const all = await client.history(session.id);
			if (destroyed) return;
			const last = all.at(-1)?.seq ?? 0;
			events = [...all, ...[...events, ...early].filter((e) => e.seq > last)];
			early = [];
			loading = false;
			await toEnd();
		} catch (error: any) {
			if (!destroyed) toast.error(error?.message ?? $i18n.t('The session could not be read.'));
			loading = false;
		}
	};
	const send = async () => {
		const words = text.trim();
		if (!words || sending) return;
		sending = true;
		key ||= client.newKey();
		try {
			await client.send(session.id, words, key);
			text = '';
			key = '';
		} catch (error: any) {
			if (error?.status) key = '';
			toast.error(error?.message ?? $i18n.t('The message was not sent.'));
		} finally {
			sending = false;
		}
	};
	const stop = async () => {
		stopping = true;
		try {
			await client.stop(session.id);
		} catch (error: any) {
			toast.error(error?.message ?? $i18n.t('The session was not stopped.'));
		} finally {
			stopping = false;
		}
	};
	void load();
	onDestroy(() => (destroyed = true));
</script>

<article class="flex h-full min-w-0 flex-1 flex-col" data-session={session.id}>
	<header class="flex items-center gap-2 px-3 py-2">
		<button
			type="button"
			class="flex size-9 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 md:hidden dark:hover:bg-gray-850"
			aria-label={$i18n.t('Back')}
			on:click={onBack}
		>
			<ArrowLeft className="size-4" />
		</button>
		<CliLogo cli={session.cli} className="size-5 shrink-0" />
		<div class="min-w-0 flex-1">
			<h2 class="truncate text-sm font-medium">
				{session.title || session.project || CLIS[session.cli] || session.cli}
			</h2>
			<p class="truncate text-xs text-gray-500">
				{[session.project, $i18n.t(ORIGINS[session.origin] ?? session.origin)]
					.filter(Boolean)
					.join(' · ')}
			</p>
		</div>
		<Badge
			type={STATES[session.state]?.badge ?? 'muted'}
			content={$i18n.t(STATES[session.state]?.label ?? session.state)}
		/>
		{#if session.link}
			<a
				class="rounded-lg px-2 py-1.5 text-xs underline-offset-2 hover:underline"
				href={session.link}
				target="_blank"
				rel="noreferrer">{$i18n.t('Open in Claude')}</a
			>
		{/if}
		{#if session.capabilities.stop.allowed}
			<Button id="cli-session-stop" loading={stopping} on:click={stop}>{$i18n.t('Stop')}</Button>
		{/if}
	</header>

	<div bind:this={scroller} class="min-h-0 flex-1 overflow-y-auto px-4 py-3">
		<div class="mx-auto flex max-w-3xl flex-col gap-4">
			{#if loading}
				<div class="flex justify-center py-10"><Spinner className="size-5" /></div>
			{:else if session.confidential}
				<p class="py-10 text-center text-sm text-gray-500">
					{$i18n.t('Confidential session: only its state is visible here.')}
				</p>
			{:else}
				{#if lines.length > shown}
					<div class="flex justify-center">
						<Button on:click={() => (shown += PAGE)}>{$i18n.t('Show earlier messages')}</Button>
					</div>
				{/if}
				{#each visible as event (event.seq)}
					{#if event.type === 'user'}
						<div
							class="max-w-[85%] self-end rounded-3xl bg-gray-50 px-4 py-2 text-sm break-words whitespace-pre-wrap dark:bg-gray-850"
							data-role="user"
						>
							{event.data.text}
						</div>
					{:else if event.type === 'assistant'}
						<div class="markdown-prose w-full min-w-0 text-sm" data-role="assistant">
							<Markdown
								id={`cli-${session.id}-${event.seq}`}
								content={event.data.text}
								editCodeBlock={false}
							/>
						</div>
					{:else if event.type === 'tool'}
						<div class="truncate font-mono text-xs text-gray-500">{event.data.tool}</div>
					{:else}
						<div class="text-sm text-red-600 dark:text-red-400" role="alert">
							{event.data.reason}
						</div>
					{/if}
				{/each}
				{#each session.requests ?? [] as request (request.id)}
					<RequestCard {request} onAnswer={client.answer} />
				{/each}
				{#if session.queued}
					<p class="text-right text-xs text-gray-500" role="status">
						{$i18n.t('{{count}} message(s) waiting to be read', { count: session.queued })}
					</p>
				{/if}
			{/if}
		</div>
	</div>

	<footer class="px-4 pb-4">
		<div class="mx-auto max-w-3xl">
			{#if session.capabilities.write.allowed}
				<form class="flex items-end gap-2" on:submit|preventDefault={send}>
					<div class="min-w-0 flex-1">
						<Textarea
							bind:value={text}
							rows={1}
							maxSize={200}
							placeholder={$i18n.t('Write to this session')}
							ariaLabel={$i18n.t('Write to this session')}
						/>
					</div>
					<Button type="submit" variant="primary" loading={sending} disabled={!text.trim()}>
						{$i18n.t('Send')}
					</Button>
				</form>
			{:else}
				<p class="text-center text-xs text-gray-500">{why(session.capabilities.write)}</p>
			{/if}
		</div>
	</footer>
</article>
