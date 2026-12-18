<script lang="ts">
	import { getContext } from 'svelte';
	import type { Writable } from 'svelte/store';
	import { splitView, withBalancedWidths } from '$lib/stores';

	const i18n: Writable<any> = getContext('i18n');
	const MIN = 240;

	const remove = (id: number) => splitView.update((v) => ({ panes: withBalancedWidths(v.panes.filter((p) => p.id !== id)) }));

	$: total = $splitView.panes.reduce((n, p) => n + p.w, 0);

	// Drag the left edge of pane i: the boundary moves, the left neighbour (the
	// previous pane, or the main chat for the first pane) takes what this pane gives.
	let dragging = false;
	const startDrag = (e: PointerEvent, index: number) => {
		e.preventDefault();
		dragging = true;
		const startX = e.clientX;
		const widths = $splitView.panes.map((p) => p.w);
		const room = (index === 0 ? window.innerWidth - 360 - (total - widths[0]) : widths[index - 1] + widths[index]) ;
		const move = (ev: PointerEvent) => {
			const dx = ev.clientX - startX;
			const mine = Math.min(Math.max(MIN, widths[index] - dx), Math.max(MIN, room - (index === 0 ? 0 : MIN)));
			const delta = widths[index] - mine;
			splitView.update((v) => ({
				panes: v.panes.map((p, i) =>
					i === index ? { ...p, w: mine } : i === index - 1 ? { ...p, w: widths[i] + delta } : p
				)
			}));
		};
		const up = () => {
			dragging = false;
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
	};
	const nudge = (e: KeyboardEvent, index: number) => {
		const step = e.key === 'ArrowLeft' ? 24 : e.key === 'ArrowRight' ? -24 : 0;
		if (!step) return;
		e.preventDefault();
		splitView.update((v) => ({
			panes: v.panes.map((p, i) =>
				i === index
					? { ...p, w: Math.max(MIN, p.w + step) }
					: i === index - 1
						? { ...p, w: Math.max(MIN, p.w - step) }
						: p
			)
		}));
	};

</script>

<div data-split-panes class="fixed inset-y-0 right-0 z-40 flex flex-row" style="width: {total}px">
	{#each $splitView.panes as pane, i (pane.id)}
		<aside
			data-split-pane
			class="relative flex min-w-0 flex-col border-l border-gray-100 bg-white dark:border-gray-850 dark:bg-gray-900"
			style="width: {pane.w}px; flex: 0 0 {pane.w}px"
			aria-label={`${$i18n.t('Panneau')} ${i + 2}`}
		>
			<div
				data-split-handle
				role="separator"
				aria-orientation="vertical"
				aria-label={$i18n.t('Redimensionner le panneau')}
				tabindex="0"
				class="absolute inset-y-0 -left-1 z-20 w-2 cursor-col-resize touch-none hover:bg-blue-500/30"
				on:pointerdown={(e) => startDrag(e, i)}
				on:keydown={(e) => nudge(e, i)}
			></div>
			<button
				type="button"
				class="absolute right-2 top-2 z-10 rounded-full bg-white/80 p-1.5 text-xs text-gray-500 hover:bg-gray-100 dark:bg-gray-900/80 dark:hover:bg-gray-800"
				aria-label={$i18n.t('Fermer le panneau')}
				on:click={() => remove(pane.id)}>✕</button
			>
			<iframe
				name="owv-pane"
				data-pane-id={pane.id}
				title={`${$i18n.t('Panneau')} ${i + 2}`}
				src={pane.src}
				class="min-h-0 w-full flex-1 border-0 {dragging ? 'pointer-events-none' : ''}"
			></iframe>
		</aside>
	{/each}
</div>
