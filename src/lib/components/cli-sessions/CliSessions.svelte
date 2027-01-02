<script lang="ts">
	import { getContext, onDestroy, onMount } from 'svelte';
	import relativeTime from 'dayjs/plugin/relativeTime';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	import dayjs from '$lib/dayjs';
	import Badge from '$lib/components/common/Badge.svelte';
	import Button from '$lib/components/common/Button.svelte';
	import NativeSelect from '$lib/components/common/NativeSelect.svelte';
	import Spinner from '$lib/components/common/Spinner.svelte';
	import CliLogo from '$lib/components/icons/CliLogo.svelte';
	import Plus from '$lib/components/icons/Plus.svelte';
	import Search from '$lib/components/icons/Search.svelte';
	import LaunchModal from './LaunchModal.svelte';
	import SessionDetail from './SessionDetail.svelte';
	import {
		CLIS,
		ORIGINS,
		STATES,
		connectCliSessions,
		type CliSession,
		type CliSessionsClient
	} from '$lib/integrations/cli-sessions';

	dayjs.extend(relativeTime);

	const i18n: any = getContext('i18n');

	let client: CliSessionsClient | null = null;
	let sessions: CliSession[] | null = null;
	let online = false;
	let failed = false;
	let destroyed = false;
	let query = '';
	let filter = 'open';
	let limit = 50;
	let showLaunch = false;
	let detail: SessionDetail;

	$: selectedId = $page.url.searchParams.get('session');
	$: selected = sessions?.find((s) => s.id === selectedId) ?? null;
	$: folders = [...new Set((sessions ?? []).map((s) => s.cwd).filter(Boolean))] as string[];
	$: words = query.trim().toLowerCase();
	$: matching = (sessions ?? []).filter(
		(s) =>
			(filter === 'all' || (filter === 'waiting' ? s.state === 'waiting' : s.state !== 'ended')) &&
			(!words ||
				[s.title, s.project, s.cwd, CLIS[s.cli]].some((v) => v?.toLowerCase().includes(words)))
	);

	const open = (id: string | null) =>
		goto(id ? `/sessions-cli?session=${encodeURIComponent(id)}` : '/sessions-cli', {
			keepFocus: true,
			noScroll: true
		});

	const connect = async () => {
		failed = false;
		try {
			const opened = await connectCliSessions({
				onChange: (list) => (sessions = list),
				onEvent: (event) => {
					if (event.sessionId === selectedId) void detail?.receive(event);
				},
				onOnline: (value) => {
					online = value;
					if (value) void detail?.load();
				}
			});
			if (destroyed) opened.close();
			else client = opened;
		} catch {
			failed = true;
		}
	};
	onMount(() => void connect());
	onDestroy(() => {
		destroyed = true;
		client?.close();
	});
</script>

<div class="flex h-full min-h-0">
	<section
		class="{selected
			? 'hidden md:flex'
			: 'flex'} h-full w-full flex-col md:w-80 md:shrink-0 lg:w-96"
		aria-label={$i18n.t('CLI sessions')}
	>
		<div class="flex items-center gap-2 px-3 py-2">
			<label
				class="flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-gray-50 px-2.5 py-1.5 dark:bg-gray-850"
			>
				<Search className="size-3.5 shrink-0" />
				<input
					class="w-full min-w-0 bg-transparent text-sm outline-hidden"
					bind:value={query}
					placeholder={$i18n.t('Search')}
					aria-label={$i18n.t('Search')}
				/>
			</label>
			<NativeSelect
				bind:value={filter}
				className="rounded-xl bg-gray-50 px-2 py-1.5 text-sm outline-hidden dark:bg-gray-850"
				options={[
					{ value: 'open', label: $i18n.t('In progress') },
					{ value: 'waiting', label: $i18n.t('Waiting for you') },
					{ value: 'all', label: $i18n.t('All') }
				]}
			/>
			{#if client?.info().rights.includes('launch')}
				<Button id="cli-session-new" variant="primary" on:click={() => (showLaunch = true)}>
					<Plus className="size-3.5" />{$i18n.t('New')}
				</Button>
			{/if}
		</div>
		{#if sessions && !online}
			<p class="px-4 py-1 text-xs text-yellow-700 dark:text-yellow-200" role="status">
				{$i18n.t('Connection lost. It resumes on its own.')}
			</p>
		{/if}
		<ul class="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
			{#if failed}
				<li class="flex flex-col items-center gap-3 px-3 py-10 text-center text-sm text-gray-500">
					{$i18n.t('AI Connections does not answer.')}
					<Button on:click={connect}>{$i18n.t('Try again')}</Button>
				</li>
			{:else if !sessions}
				<li class="flex justify-center py-10"><Spinner className="size-5" /></li>
			{:else if !matching.length}
				<li class="px-3 py-10 text-center text-sm text-gray-500">{$i18n.t('No session')}</li>
			{/if}
			{#each matching.slice(0, limit) as s (s.id)}
				<li>
					<a
						href={`/sessions-cli?session=${encodeURIComponent(s.id)}`}
						class="flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-gray-100 dark:hover:bg-gray-850 {s.id ===
						selectedId
							? 'bg-gray-100 dark:bg-gray-850'
							: ''}"
						aria-current={s.id === selectedId ? 'page' : undefined}
						data-session-row={s.id}
					>
						<CliLogo cli={s.cli} className="size-5 shrink-0" />
						<span class="min-w-0 flex-1">
							<span class="block truncate text-sm">
								{s.confidential
									? $i18n.t('Confidential session')
									: s.title || s.project || CLIS[s.cli] || s.cli}
							</span>
							<span class="block truncate text-xs text-gray-500">
								{[s.project, $i18n.t(ORIGINS[s.origin] ?? s.origin), dayjs(s.updatedAt).fromNow()]
									.filter(Boolean)
									.join(' · ')}
							</span>
						</span>
						<Badge
							type={STATES[s.state]?.badge ?? 'muted'}
							content={$i18n.t(STATES[s.state]?.label ?? s.state)}
						/>
					</a>
				</li>
			{/each}
			{#if matching.length > limit}
				<li class="flex justify-center py-3">
					<Button on:click={() => (limit += 50)}>{$i18n.t('Show more')}</Button>
				</li>
			{/if}
		</ul>
	</section>

	{#if selected && client}
		{#key selected.id}
			<SessionDetail bind:this={detail} session={selected} {client} onBack={() => open(null)} />
		{/key}
	{:else}
		<div class="hidden flex-1 items-center justify-center text-sm text-gray-500 md:flex">
			{$i18n.t('Choose a session')}
		</div>
	{/if}
</div>

{#if client}
	<LaunchModal bind:show={showLaunch} {client} {folders} onLaunched={(s) => open(s.id)} />
{/if}
