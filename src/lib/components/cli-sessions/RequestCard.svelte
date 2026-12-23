<script lang="ts">
	import { getContext } from 'svelte';
	import { toast } from 'svelte-sonner';

	import Button from '$lib/components/common/Button.svelte';
	import Check from '$lib/components/icons/Check.svelte';
	import type { Answer, Question, SessionRequest } from '$lib/integrations/cli-sessions';

	const i18n: any = getContext('i18n');

	export let request: SessionRequest;
	export let onAnswer: (requestId: string, answer: Answer) => Promise<unknown>;

	let choices: Record<string, string[]> = {};
	let sending = false;

	$: questions = request.data.questions ?? [];
	$: complete = questions.every((q) => choices[q.question]?.length);

	const several = (q: Question) => q.multiSelect || q.multiple;
	const choose = (q: Question, label: string) => {
		const now = choices[q.question] ?? [];
		choices[q.question] = !several(q)
			? [label]
			: now.includes(label)
				? now.filter((l) => l !== label)
				: [...now, label];
	};
	const answer = async (value: Answer) => {
		sending = true;
		try {
			await onAnswer(request.id, value);
		} catch (error: any) {
			toast.error(error?.message ?? $i18n.t('The answer was not sent.'));
		} finally {
			sending = false;
		}
	};
	const send = () =>
		answer({
			allow: true,
			answers: Object.fromEntries(
				questions.map((q) => [
					q.question,
					several(q) ? choices[q.question] : choices[q.question][0]
				])
			)
		});
</script>

<section
	class="flex flex-col gap-3 rounded-2xl bg-gray-50 p-3 text-sm dark:bg-gray-850"
	aria-label={$i18n.t('Waiting for you')}
	data-request={request.id}
>
	{#if request.kind === 'question'}
		{#each questions as q (q.question)}
			<fieldset class="flex flex-col gap-2">
				<legend class="mb-2 font-medium">{q.question}</legend>
				{#each q.options ?? [] as option (option.label)}
					<button
						type="button"
						role={several(q) ? 'checkbox' : 'radio'}
						aria-checked={(choices[q.question] ?? []).includes(option.label)}
						class="flex w-full items-start gap-2 rounded-xl px-2.5 py-2 text-left transition hover:bg-gray-100 dark:hover:bg-gray-800 {(
							choices[q.question] ?? []
						).includes(option.label)
							? 'bg-gray-100 dark:bg-gray-800'
							: ''}"
						on:click={() => choose(q, option.label)}
					>
						<span class="mt-0.5 size-4 shrink-0" aria-hidden="true">
							{#if (choices[q.question] ?? []).includes(option.label)}
								<Check className="size-4" />
							{/if}
						</span>
						<span>
							{option.label}
							{#if option.description}
								<span class="block text-xs text-gray-500">{option.description}</span>
							{/if}
						</span>
					</button>
				{/each}
			</fieldset>
		{/each}
		<div class="flex gap-2">
			<Button variant="primary" disabled={!complete} loading={sending} on:click={send}>
				{$i18n.t('Send')}
			</Button>
			<Button disabled={sending} on:click={() => answer({ allow: false })}>
				{$i18n.t('Decline to answer')}
			</Button>
		</div>
	{:else}
		<p class="font-medium">
			{$i18n.t('Allow {{tool}}?', { tool: request.data.tool ?? '' })}
		</p>
		{#if request.data.detail}
			<pre
				class="max-h-48 overflow-auto rounded-xl bg-white p-2.5 text-xs whitespace-pre-wrap break-words dark:bg-gray-900">{request
					.data.detail}</pre>
		{/if}
		<div class="flex gap-2">
			<Button variant="primary" loading={sending} on:click={() => answer({ allow: true })}>
				{$i18n.t('Allow')}
			</Button>
			<Button disabled={sending} on:click={() => answer({ allow: false })}>
				{$i18n.t('Deny')}
			</Button>
		</div>
	{/if}
</section>
