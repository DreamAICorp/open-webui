<script lang="ts">
	import { getContext, onDestroy } from 'svelte';
	import type { Writable } from 'svelte/store';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { get } from 'svelte/store';
	import Modal from '$lib/components/common/Modal.svelte';
	import { folders, socket } from '$lib/stores';
	import { WEBUI_API_BASE_URL } from '$lib/constants';
	import { getChatList, updateChatFolderIdById } from '$lib/apis/chats';
	import { getFolders } from '$lib/apis/folders';

	const i18n: Writable<any> = getContext('i18n');

	export let show = false;
	export let onUpdate: () => void = () => {};

	type Tab = 'running' | 'organize';
	let tab: Tab = 'running';

	const api = async (path: string, init: RequestInit = {}) => {
		const res = await fetch(`${WEBUI_API_BASE_URL}${path}`, {
			...init,
			headers: {
				'Content-Type': 'application/json',
				authorization: `Bearer ${localStorage.token}`,
				...(init.headers ?? {})
			}
		});
		if (!res.ok) throw await res.json().catch(() => ({ detail: res.statusText }));
		return res.json();
	};

	const folderName = (id?: string | null) =>
		id ? (($folders as any[]).find((f) => f.id === id)?.name ?? '—') : $i18n.t('Sans dossier');

	const ago = (ts: number) => {
		const s = Math.max(0, Math.floor(Date.now() / 1000 - ts));
		if (s < 60) return `${s} s`;
		if (s < 3600) return `${Math.floor(s / 60)} min`;
		if (s < 86400) return `${Math.floor(s / 3600)} h`;
		return `${Math.floor(s / 86400)} j`;
	};

	// ---- En cours ---------------------------------------------------------
	let running: any[] = [];
	let runningLoaded = false;
	let refreshTimer: any;

	const loadRunning = async () => {
		try {
			running = await api('/chats/in-progress');
		} catch (e) {
			running = [];
		}
		runningLoaded = true;
	};
	const scheduleRefresh = () => {
		clearTimeout(refreshTimer);
		refreshTimer = setTimeout(() => {
			if (show) void loadRunning();
		}, 600);
	};

	// Live updates come from the existing socket stream (no polling).
	let boundSocket: any = null;
	const bind = () => {
		const s = get(socket);
		if (!s || s === boundSocket) return;
		boundSocket?.off('events', scheduleRefresh);
		s.on('events', scheduleRefresh);
		boundSocket = s;
	};
	onDestroy(() => {
		clearTimeout(refreshTimer);
		boundSocket?.off('events', scheduleRefresh);
	});

	$: if (show) {
		bind();
		void loadRunning();
		void loadRecent();
	}

	const openChat = async (id: string) => {
		show = false;
		await goto(`/c/${id}`);
	};

	$: byFolder = Object.entries(
		running.reduce((acc: Record<string, any[]>, chat) => {
			(acc[chat.folder_id ?? ''] ??= []).push(chat);
			return acc;
		}, {})
	);

	// ---- Organiser: archiver par portée + déplacer --------------------------
	const DAY = 86400;
	let scope = 'yesterday';
	let archiving = false;

	const range = (): { since: number; until?: number } => {
		const d = new Date();
		d.setHours(0, 0, 0, 0);
		const today = Math.floor(d.getTime() / 1000);
		const now = Math.floor(Date.now() / 1000);
		switch (scope) {
			case 'today':
				return { since: today };
			case 'yesterday':
				return { since: today - DAY, until: today };
			case 'week':
				return { since: now - 7 * DAY };
			case 'older':
				return { since: 0, until: now - 7 * DAY };
			case 'before-today':
				return { since: 0, until: today };
			default:
				return { since: 0 };
		}
	};

	const archiveScope = async () => {
		archiving = true;
		try {
			const { archived } = await api('/chats/archive/range', {
				method: 'POST',
				body: JSON.stringify(range())
			});
			toast.success(
				archived
					? $i18n.t('{{n}} conversation(s) archivée(s). Restaurables depuis les chats archivés.', { n: archived })
					: $i18n.t('Aucune conversation à archiver pour cette période.')
			);
			onUpdate();
			await loadRecent();
		} catch (e: any) {
			toast.error(e?.detail ?? `${e}`);
		}
		archiving = false;
	};

	let recent: any[] = [];
	let selected: Record<string, boolean> = {};
	let target = '';
	let moving = false;

	const loadRecent = async () => {
		const pages = await Promise.all(
			[1, 2].map((p) => getChatList(localStorage.token, p, false, true).catch(() => []))
		);
		recent = pages.flat();
		selected = {};
		if (!($folders as any[]).length) folders.set(await getFolders(localStorage.token).catch(() => []));
	};

	$: selectedIds = Object.keys(selected).filter((k) => selected[k]);

	const moveSelected = async () => {
		moving = true;
		try {
			for (const id of selectedIds) await updateChatFolderIdById(localStorage.token, id, target || undefined);
			toast.success($i18n.t('{{n}} conversation(s) déplacée(s).', { n: selectedIds.length }));
			onUpdate();
			await loadRecent();
		} catch (e: any) {
			toast.error(`${e?.detail ?? e}`);
		}
		moving = false;
	};

	const tabClass = (t: Tab) =>
		`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
			tab === t
				? 'bg-gray-100 dark:bg-gray-800'
				: 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-850'
		}`;
</script>

<Modal size="lg" bind:show>
	<div class="p-4 text-gray-700 dark:text-gray-200" data-chat-organizer>
		<div class="mb-3 flex items-center gap-1">
			<button type="button" class={tabClass('running')} on:click={() => (tab = 'running')}>
				{$i18n.t('En cours')}{running.length ? ` (${running.length})` : ''}
			</button>
			<button type="button" class={tabClass('organize')} on:click={() => (tab = 'organize')}>
				{$i18n.t('Organiser')}
			</button>
			<button
				type="button"
				class="ml-auto rounded-full p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
				aria-label={$i18n.t('Close')}
				on:click={() => (show = false)}>✕</button
			>
		</div>

		{#if tab === 'running'}
			<div class="max-h-[60vh] overflow-y-auto" data-organizer-running>
				{#if !runningLoaded}
					<div class="py-6 text-center text-sm text-gray-500">…</div>
				{:else if running.length === 0}
					<div class="py-6 text-center text-sm text-gray-500">
						{$i18n.t('Aucune conversation en cours de réponse.')}
					</div>
				{:else}
					{#each byFolder as [folderId, chats]}
						<div class="mb-3">
							<div class="px-2 pb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
								{folderName(folderId)}
							</div>
							{#each chats as chat (chat.id)}
								<button
									type="button"
									class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
									on:click={() => openChat(chat.id)}
								>
									<span class="size-2 shrink-0 animate-pulse rounded-full bg-emerald-500"></span>
									<span class="min-w-0 flex-1 truncate text-sm">{chat.title}</span>
									<span class="shrink-0 text-xs text-gray-500">{ago(chat.updated_at)}</span>
								</button>
							{/each}
						</div>
					{/each}
				{/if}
			</div>
		{:else}
			<div class="mb-4 rounded-xl border border-gray-100 p-3 dark:border-gray-800" data-organizer-archive>
				<div class="mb-2 text-sm font-medium">{$i18n.t('Archiver des conversations')}</div>
				<div class="flex flex-wrap items-center gap-2">
					<select
						bind:value={scope}
						aria-label={$i18n.t('Période')}
						class="rounded-lg border border-gray-200 bg-transparent px-2 py-1 text-sm dark:border-gray-700"
					>
						<option value="today">{$i18n.t("Aujourd'hui")}</option>
						<option value="yesterday">{$i18n.t('Hier')}</option>
						<option value="week">{$i18n.t('7 derniers jours')}</option>
						<option value="before-today">{$i18n.t("Avant aujourd'hui")}</option>
						<option value="older">{$i18n.t('Plus de 7 jours')}</option>
					</select>
					<button
						type="button"
						disabled={archiving}
						class="rounded-lg bg-black px-3 py-1 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
						on:click={archiveScope}>{$i18n.t('Archiver')}</button
					>
					<span class="text-xs text-gray-500"
						>{$i18n.t('Les conversations épinglées ou en cours de réponse sont conservées.')}</span
					>
				</div>
			</div>

			<div class="rounded-xl border border-gray-100 p-3 dark:border-gray-800" data-organizer-move>
				<div class="mb-2 flex flex-wrap items-center gap-2">
					<div class="mr-auto text-sm font-medium">{$i18n.t('Déplacer vers un dossier')}</div>
					<select
						bind:value={target}
						aria-label={$i18n.t('Dossier')}
						class="rounded-lg border border-gray-200 bg-transparent px-2 py-1 text-sm dark:border-gray-700"
					>
						<option value="">{$i18n.t('Sans dossier')}</option>
						{#each $folders as folder}
							<option value={folder.id}>{folder.name}</option>
						{/each}
					</select>
					<button
						type="button"
						disabled={moving || selectedIds.length === 0}
						class="rounded-lg bg-black px-3 py-1 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
						on:click={moveSelected}>{$i18n.t('Déplacer')} ({selectedIds.length})</button
					>
				</div>
				<div class="max-h-[34vh] overflow-y-auto">
					{#each recent as chat (chat.id)}
						<label class="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-gray-100 dark:hover:bg-gray-800">
							<input type="checkbox" bind:checked={selected[chat.id]} />
							<span class="min-w-0 flex-1 truncate text-sm">{chat.title}</span>
							<span class="shrink-0 text-xs text-gray-500">{folderName(chat.folder_id)} · {ago(chat.updated_at)}</span>
						</label>
					{/each}
				</div>
			</div>
		{/if}
	</div>
</Modal>
