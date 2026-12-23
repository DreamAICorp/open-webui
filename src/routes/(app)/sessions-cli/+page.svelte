<script lang="ts">
	import { getContext, onMount } from 'svelte';
	import { goto } from '$app/navigation';

	import CliSessions from '$lib/components/cli-sessions/CliSessions.svelte';
	import Tooltip from '$lib/components/common/Tooltip.svelte';
	import SidebarIcon from '$lib/components/icons/Sidebar.svelte';
	import { WEBUI_NAME, mobile, showSidebar, user } from '$lib/stores';

	const i18n: any = getContext('i18n');

	onMount(() => {
		if ($user?.role !== 'admin') goto('/');
	});
</script>

<svelte:head>
	<title>{$i18n.t('CLI sessions')} • {$WEBUI_NAME}</title>
</svelte:head>

{#if $user?.role === 'admin'}
	<div
		class="flex h-screen max-h-[100dvh] w-full max-w-full flex-col transition-width duration-200 ease-in-out {$showSidebar
			? 'md:max-w-[calc(100%-var(--sidebar-width))]'
			: ''}"
	>
		<div class="flex shrink-0 items-center gap-1 px-2.5 pt-2 pb-1">
			{#if $mobile}
				<Tooltip content={$showSidebar ? $i18n.t('Close Sidebar') : $i18n.t('Open Sidebar')}>
					<button
						type="button"
						class="flex size-9 items-center justify-center text-gray-400 transition"
						aria-label={$showSidebar ? $i18n.t('Close Sidebar') : $i18n.t('Open Sidebar')}
						on:click={() => showSidebar.set(!$showSidebar)}
					>
						<SidebarIcon className="size-4" />
					</button>
				</Tooltip>
			{/if}
			<h1 class="px-1 text-sm">{$i18n.t('CLI sessions')}</h1>
		</div>
		<div class="min-h-0 flex-1"><CliSessions /></div>
	</div>
{/if}
