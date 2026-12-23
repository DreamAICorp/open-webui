<script lang="ts">
	import Spinner from './Spinner.svelte';

	export let variant: 'primary' | 'secondary' = 'secondary';
	export let type: 'button' | 'submit' = 'button';
	export let disabled = false;
	export let loading = false;
	export let id: string | undefined = undefined;

	const variants = {
		primary:
			'bg-black hover:bg-gray-900 text-white dark:bg-white dark:text-black dark:hover:bg-gray-100',
		secondary:
			'bg-gray-50 hover:bg-gray-100 text-gray-800 dark:bg-gray-850 dark:hover:bg-gray-800 dark:text-gray-200'
	};
</script>

<button
	{id}
	{type}
	disabled={disabled || loading}
	class="flex min-h-9 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-50 {variants[
		variant
	]}"
	on:click
>
	{#if loading}<Spinner className="size-3.5" />{/if}
	<slot />
</button>
