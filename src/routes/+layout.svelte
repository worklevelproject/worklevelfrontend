<script>
	import '../app.css';
	import { onMount } from 'svelte';
	import { tryRestoreSession } from '$lib/feat/auth/data/bootstrap.js';
	import { authReady } from '$lib/feat/auth/presentation/state/authReady.js';
	import Toast from '$lib/feat/global/Toast.svelte';
	import ConfirmModal from '$lib/feat/global/ConfirmModal.svelte';
	import DrawerHost from '$lib/feat/global/DrawerHost.svelte';
	import LoadingOverlay from '$lib/feat/global/LoadingOverlay.svelte';

	let { children } = $props();

	onMount(async () => {
		await tryRestoreSession();
		authReady.set(true);
	});
</script>

{@render children?.()}

<Toast />
<ConfirmModal />
<DrawerHost />
<LoadingOverlay />
