<script>
	import ProtectedLayout from '$lib/feat/shell/presentation/widget/ProtectedLayout.svelte';
	let { children } = $props();
</script>

<ProtectedLayout owner={true}>
	{@render children?.()}
</ProtectedLayout>
