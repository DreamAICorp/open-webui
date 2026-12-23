<script lang="ts">
	export let cli = '';
	export let className = 'size-4';
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	class={className}
	aria-hidden="true"
>
	{#if cli === 'claude'}
		<path
			d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"
			stroke-width="2.2"
			stroke-linecap="round"
		/>
	{:else if cli === 'opencode'}
		<rect x="4" y="3.5" width="16" height="17" rx="2.5" stroke-width="2" />
		<rect x="9" y="8.5" width="6" height="7" fill="currentColor" stroke="none" />
	{:else}
		<path
			d="m6 8 4 4-4 4m6 0h6"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{/if}
</svg>
