<script lang="ts">
	import { getContext } from 'svelte';
	import type { Writable } from 'svelte/store';
	import type { i18n as i18nType } from 'i18next';
	import { toast } from 'svelte-sonner';

	import Spinner from '$lib/components/common/Spinner.svelte';
	import { registerOAuthClient, initiateOAuthRedirect } from '$lib/apis/configs';
	import {
		MCP_CATALOG,
		MCP_CATALOG_CATEGORIES,
		MCP_CATALOG_SOURCES,
		buildCatalogConnection,
		type McpCatalogCategory,
		type McpCatalogEntry
	} from '$lib/mcp/catalog';

	const i18n = getContext<Writable<i18nType>>('i18n');

	type ToolServerConnection = {
		type?: string;
		url?: string;
		auth_type?: string;
		config?: Record<string, unknown>;
		info?: {
			id?: string;
			oauth_client_info?: string;
			[key: string]: unknown;
		};
		[key: string]: unknown;
	};

	export let servers: ToolServerConnection[] = [];
	export let onSave: (next: ToolServerConnection[]) => Promise<void>;
	export let onConfigure: (entry: McpCatalogEntry) => void;

	const categoryKeys: Record<McpCatalogCategory, string> = {
		'AI & media': 'settings.admin.integrations.mcpCatalog.categories.aiMedia',
		'Google Workspace': 'settings.admin.integrations.mcpCatalog.categories.googleWorkspace',
		Productivity: 'settings.admin.integrations.mcpCatalog.categories.productivity',
		Developer: 'settings.admin.integrations.mcpCatalog.categories.developer',
		'Business & marketing': 'settings.admin.integrations.mcpCatalog.categories.businessMarketing'
	};

	const authKeys: Record<McpCatalogEntry['auth'], string> = {
		'oauth_2.1': 'settings.admin.integrations.mcpCatalog.auth.oauth',
		'oauth_2.1_static': 'settings.admin.integrations.mcpCatalog.auth.staticOAuth',
		bearer: 'settings.admin.integrations.mcpCatalog.auth.bearer'
	};

	const categoryBadgeClass: Record<McpCatalogCategory, string> = {
		'AI & media': 'bg-purple-500/10 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300',
		'Google Workspace': 'bg-blue-500/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
		Productivity: 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
		Developer: 'bg-orange-500/10 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
		'Business & marketing': 'bg-rose-500/10 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
	};

	let query = '';
	let busyId = '';
	let error = '';

	$: normalizedQuery = query.trim().toLowerCase();
	$: filtered = MCP_CATALOG.filter(
		(entry) =>
			!normalizedQuery ||
			[
				entry.id,
				entry.name,
				entry.description,
				entry.category,
				entry.repository ?? '',
				entry.docs ?? ''
			].some((value) => value.toLowerCase().includes(normalizedQuery))
	);
	$: grouped = MCP_CATALOG_CATEGORIES.map((category) => ({
		category,
		entries: filtered.filter((entry) => entry.category === category)
	})).filter((group) => group.entries.length > 0);

	const connectionFor = (entry: McpCatalogEntry) =>
		(servers ?? []).find(
			(server) =>
				server?.info?.id === entry.id || (server?.type === 'mcp' && server?.url === entry.url)
		);

	const repositoryName = (url: string) =>
		url.replace(/^https?:\/\/github\.com\//, '').replace(/\/$/, '');

	const register = async (entry: McpCatalogEntry) => {
		const response = await registerOAuthClient(
			localStorage.token,
			{
				url: entry.url,
				client_id: entry.id,
				client_name: entry.name,
				...(entry.scope ? { oauth_scope: entry.scope } : {})
			},
			'mcp'
		);

		if (!response?.oauth_client_info) {
			throw new Error($i18n.t('settings.admin.integrations.mcpCatalog.registrationFailed'));
		}

		return response.oauth_client_info;
	};

	const connect = async (entry: McpCatalogEntry) => {
		if (busyId) return;

		busyId = entry.id;
		error = '';

		try {
			const existing = connectionFor(entry);
			const needsRegistration =
				!existing ||
				existing.info?.id !== entry.id ||
				existing.auth_type !== 'oauth_2.1' ||
				!existing.info?.oauth_client_info;

			if (needsRegistration) {
				const oauthClientInfo = await register(entry);
				const rebuilt = buildCatalogConnection(entry, oauthClientInfo);
				if (existing) {
					const updated = {
						...existing,
						...rebuilt,
						config: { ...(existing.config ?? {}), ...rebuilt.config },
						info: { ...(existing.info ?? {}), ...rebuilt.info }
					};
					await onSave((servers ?? []).map((server) => (server === existing ? updated : server)));
				} else {
					await onSave([...(servers ?? []), rebuilt]);
				}
			}

			initiateOAuthRedirect({
				id: `server:mcp:${entry.id}`,
				serverId: entry.id,
				authType: 'mcp'
			});
		} catch (err) {
			error = err instanceof Error ? err.message : String(err);
			toast.error(error);
		} finally {
			busyId = '';
		}
	};
</script>

<section class="space-y-3" aria-labelledby="mcp-catalog-heading">
	<div class="flex flex-col gap-1">
		<h3 id="mcp-catalog-heading" class="text-xs text-gray-600 dark:text-gray-400">
			{$i18n.t('settings.admin.integrations.mcpCatalog.title')}
		</h3>
		<p class="text-[0.6875rem] leading-relaxed text-gray-400 dark:text-gray-600">
			{$i18n.t('settings.admin.integrations.mcpCatalog.description')}
		</p>
	</div>

	<label class="sr-only" for="mcp-catalog-search">
		{$i18n.t('settings.admin.integrations.mcpCatalog.searchLabel')}
	</label>
	<input
		id="mcp-catalog-search"
		type="search"
		bind:value={query}
		placeholder={$i18n.t('settings.admin.integrations.mcpCatalog.searchPlaceholder')}
		class="w-full rounded-lg border border-gray-100/50 bg-gray-50/40 px-2.5 py-1.5 text-xs text-gray-700 outline-hidden transition-colors placeholder:text-gray-300 focus:border-blue-400 dark:border-white/[0.04] dark:bg-white/[0.03] dark:text-gray-300 dark:placeholder:text-gray-700 dark:focus:border-blue-500"
		autocomplete="off"
	/>

	{#if error}
		<p role="alert" class="text-xs text-red-600 dark:text-red-400">{error}</p>
	{/if}

	{#if grouped.length === 0}
		<p class="text-xs text-gray-400 dark:text-gray-600">
			{$i18n.t('settings.admin.integrations.mcpCatalog.empty')}
		</p>
	{:else}
		{#each grouped as group (group.category)}
			<div class="space-y-1.5">
				<h4 class="text-[0.6875rem] font-medium text-gray-500 dark:text-gray-500">
					{$i18n.t(categoryKeys[group.category])}
				</h4>

				<div class="grid gap-1.5">
					{#each group.entries as entry (entry.id)}
						{@const existing = connectionFor(entry)}
						{@const isOAuthConnection =
							existing?.auth_type === 'oauth_2.1' || existing?.auth_type === 'oauth_2.1_static'}
						<div
							class="flex flex-col gap-2 rounded-xl border border-gray-100/70 p-2.5 dark:border-white/[0.06]"
						>
							<div class="flex items-start justify-between gap-3">
								<div class="flex min-w-0 items-start gap-2">
									<span
										class="mt-0.5 flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-white p-0.5 dark:border-white/10"
									>
										<img
											src={`/mcp-icons/${entry.id}.svg`}
											alt=""
											class="size-full object-contain"
											loading="lazy"
										/>
									</span>
									<div class="min-w-0">
										<div class="flex flex-wrap items-center gap-1.5">
											<span class="text-xs font-medium text-gray-800 dark:text-gray-200">
												{entry.name}
											</span>
											<span
												class="rounded-md px-1.5 py-0.5 text-[0.625rem] {categoryBadgeClass[
													entry.category
												]}"
											>
												{$i18n.t(authKeys[entry.auth])}
											</span>
										</div>
										<p
											class="mt-0.5 text-[0.6875rem] leading-relaxed text-gray-500 dark:text-gray-400"
										>
											{entry.description}
										</p>
										{#if entry.noteKey}
											<p
												class="mt-1 text-[0.6875rem] leading-relaxed text-amber-700 dark:text-amber-300"
											>
												{$i18n.t(entry.noteKey)}
											</p>
										{/if}
										<div class="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem]">
											{#if entry.repository}
												<a
													class="text-gray-500 underline decoration-gray-300 underline-offset-2 hover:text-gray-700 dark:text-gray-500 dark:decoration-gray-700 dark:hover:text-gray-300"
													href={entry.repository}
													target="_blank"
													rel="noopener noreferrer"
												>
													{repositoryName(entry.repository)} ↗
												</a>
											{/if}
											{#if entry.docs}
												<a
													class="text-gray-500 underline decoration-gray-300 underline-offset-2 hover:text-gray-700 dark:text-gray-500 dark:decoration-gray-700 dark:hover:text-gray-300"
													href={entry.docs}
													target="_blank"
													rel="noopener noreferrer"
												>
													{$i18n.t('settings.admin.integrations.mcpCatalog.documentation')} ↗
												</a>
											{/if}
										</div>
									</div>
								</div>

								<div class="flex shrink-0 items-center gap-1.5">
									{#if existing}
										<span
											class="rounded-full bg-green-500/10 px-2 py-1 text-[0.625rem] text-green-700 dark:bg-green-500/15 dark:text-green-300"
										>
											{$i18n.t('settings.admin.integrations.mcpCatalog.added')}
										</span>
										{#if entry.auth === 'oauth_2.1' && isOAuthConnection}
											<button
												type="button"
												class="flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[0.6875rem] font-medium text-white transition hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-gray-100"
												disabled={!!busyId}
												on:click={() => connect(entry)}
											>
												{#if busyId === entry.id}
													<Spinner className="size-3" />
												{/if}
												{$i18n.t('settings.admin.integrations.mcpCatalog.reconnect')}
											</button>
										{/if}
									{:else if entry.auth === 'oauth_2.1'}
										<button
											type="button"
											class="flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[0.6875rem] font-medium text-white transition hover:bg-gray-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-gray-100"
											disabled={!!busyId}
											on:click={() => connect(entry)}
										>
											{#if busyId === entry.id}
												<Spinner className="size-3" />
											{/if}
											{$i18n.t('settings.admin.integrations.mcpCatalog.connect')}
										</button>
									{:else}
										<button
											type="button"
											class="rounded-full border border-gray-200 px-2.5 py-1 text-[0.6875rem] font-medium text-gray-700 transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5"
											disabled={!!busyId}
											on:click={() => onConfigure(entry)}
										>
											{$i18n.t('settings.admin.integrations.mcpCatalog.configure')}
										</button>
									{/if}
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/each}
	{/if}

	<div class="space-y-1.5 border-t border-gray-100/50 pt-3 dark:border-white/[0.04]">
		<h4 class="text-[0.6875rem] font-medium text-gray-500 dark:text-gray-500">
			{$i18n.t('settings.admin.integrations.mcpCatalog.sources')}
		</h4>
		<p class="text-[0.6875rem] leading-relaxed text-gray-400 dark:text-gray-600">
			{$i18n.t('settings.admin.integrations.mcpCatalog.sourcesDescription')}
		</p>
		<div class="flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem]">
			{#each MCP_CATALOG_SOURCES as source (source.url)}
				<a
					class="text-gray-500 underline decoration-gray-300 underline-offset-2 hover:text-gray-700 dark:text-gray-500 dark:decoration-gray-700 dark:hover:text-gray-300"
					href={source.url}
					target="_blank"
					rel="noopener noreferrer"
				>
					{source.label} ↗
				</a>
			{/each}
		</div>
	</div>
</section>
