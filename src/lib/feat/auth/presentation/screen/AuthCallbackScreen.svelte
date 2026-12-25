<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { setAccessToken } from '$lib/core/network/token.js';
	import { resolveEntryPath } from '$lib/feat/auth/presentation/state/session.js';

	let error = $state('');

	onMount(async () => {
		const token = page.url.searchParams.get('accessToken');
		if (!token) {
			error = '로그인 토큰을 받지 못했어요.';
			return;
		}
		setAccessToken(token);
		// 주소에 토큰이 들어 있으므로 뒤로 가기 기록에 남지 않게 교체한다
		try {
			await goto(await resolveEntryPath(), { replaceState: true });
		} catch {
			await goto('/onboarding', { replaceState: true });
		}
	});
</script>

<svelte:head><title>로그인 중 · WORKLEVEL</title></svelte:head>

<div style="display:flex;align-items:center;justify-content:center;min-height:100vh;color:var(--pewter)">
	{#if error}
		<div>
			<p>{error}</p>
			<a class="link b" href="/login">다시 로그인</a>
		</div>
	{:else}
		<p>로그인 처리 중이에요…</p>
	{/if}
</div>
