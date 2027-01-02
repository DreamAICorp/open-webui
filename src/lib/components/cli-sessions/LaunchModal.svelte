<script lang="ts">
	import { getContext } from 'svelte';
	import { toast } from 'svelte-sonner';

	import Button from '$lib/components/common/Button.svelte';
	import Modal from '$lib/components/common/Modal.svelte';
	import NativeSelect from '$lib/components/common/NativeSelect.svelte';
	import Textarea from '$lib/components/common/Textarea.svelte';
	import { CLIS, type CliSession, type CliSessionsClient } from '$lib/integrations/cli-sessions';

	const i18n: any = getContext('i18n');

	export let show = false;
	export let client: CliSessionsClient;
	export let folders: string[] = [];
	export let onLaunched: (session: CliSession) => void;

	const field =
		'w-full rounded-lg bg-gray-50 px-3 py-2 text-sm outline-hidden dark:bg-gray-850 dark:text-gray-200';

	let cli = '';
	let cwd = '';
	let prompt = '';
	let key = '';
	let loading = false;

	$: clis = client.info().clis;
	$: if (show && !cli) cli = clis[0] ?? '';
	// One key for one intention: sent again after a failure, it never starts a second agent.
	$: if (show && !key) key = client.newKey();

	const launch = async () => {
		loading = true;
		try {
			const session = await client.launch({ cli, cwd: cwd.trim(), prompt: prompt.trim() }, key);
			prompt = '';
			key = '';
			show = false;
			onLaunched(session);
		} catch (error: any) {
			if (error?.status) key = '';
			toast.error(error?.message ?? $i18n.t('The session was not started.'));
		} finally {
			loading = false;
		}
	};
</script>

<Modal bind:show size="sm">
	<form class="flex flex-col gap-4 p-5" on:submit|preventDefault={launch}>
		<h2 class="text-lg font-medium">{$i18n.t('New CLI session')}</h2>
		<label class="flex flex-col gap-1 text-xs text-gray-500">
			{$i18n.t('Agent')}
			<NativeSelect
				bind:value={cli}
				className={field}
				required
				options={clis.map((id) => ({ value: id, label: CLIS[id] ?? id }))}
			/>
		</label>
		<label class="flex flex-col gap-1 text-xs text-gray-500">
			{$i18n.t('Project folder on the server')}
			<input
				bind:value={cwd}
				class={field}
				name="cwd"
				required
				list="cli-session-folders"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
			/>
			<datalist id="cli-session-folders">
				{#each folders as folder (folder)}<option value={folder}></option>{/each}
			</datalist>
		</label>
		<div class="flex flex-col gap-1 text-xs text-gray-500">
			{$i18n.t('Request')}
			<Textarea bind:value={prompt} rows={4} minSize={96} required ariaLabel={$i18n.t('Request')} />
		</div>
		<div class="flex justify-end gap-2">
			<Button on:click={() => (show = false)}>{$i18n.t('Cancel')}</Button>
			<Button
				type="submit"
				variant="primary"
				{loading}
				disabled={!cli || !cwd.trim() || !prompt.trim()}>{$i18n.t('Start')}</Button
			>
		</div>
	</form>
</Modal>
