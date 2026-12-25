<script>
	import { onMount, onDestroy, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { authReady } from '$lib/feat/auth/presentation/state/authReady.js';
	import { session, isOwner } from '$lib/feat/auth/presentation/state/session.js';
	import { getAccessToken } from '$lib/core/network/token.js';
	import { startPolling, stopPolling } from '$lib/feat/notification/presentation/state/notifications.js';
	import { setupPushNotifications, onForegroundAlarmPush } from '$lib/core/firebase/messaging.js';
	import { goToPushAlarm } from '$lib/feat/notification/util/alarmNav.js';
	import { showToast } from '$lib/core/state/toast.js';
	import { titleFor } from '$lib/feat/shell/util/titles.js';
	import { counterpartPath } from '$lib/feat/shell/util/viewMap.js';
	import Shell from './Shell.svelte';

	/** @type {{owner: boolean, children?: import('svelte').Snippet}} */
	let { owner, children } = $props();

	/** 세션 복원 시도가 끝났는지 */
	let restored = $state(false);
	/** 진입 가드를 한 번이라도 통과했는지(이후 이동 중에도 화면을 유지한다) */
	let checked = $state(false);

	/** 이 화면에 있으면 안 될 때 보낼 경로. 있어도 되면 null */
	const redirectTo = $derived.by(() => {
		if (!restored) return null;
		if (!$session.storeId) return '/onboarding';
		if (owner !== $isOwner) {
			// 점주↔테스트 멤버 전환으로 역할이 바뀐 경우 같은 종류의 화면으로 보낸다. 이동하면서 바뀌는
			// 경로로 다시 계산하지 않도록 현재 경로는 추적하지 않는다
			return counterpartPath(untrack(() => page.url.pathname), $isOwner ? 'owner' : 'staff');
		}
		// 초대 코드로 가입한 직원은 개인정보 수집·이용 동의를 마쳐야 직원 화면을 쓸 수 있다(점주의 테스트 멤버 대리 접근은 제외)
		if (!owner && !$session.acting && !$session.privacyConsented && page.url.pathname !== '/staff/welcome') {
			return '/staff/welcome';
		}
		return null;
	});

	// authReady에만 반응한다 - restoreSession()이 session을 바꾸므로 session은 의존성에서 뺀다
	$effect(() => {
		if ($authReady) untrack(restoreSession);
	});

	async function restoreSession() {
		if (!getAccessToken()) {
			await goto('/login');
			return;
		}
		if (!$session.ready) {
			try {
				await session.loadFromStorage();
			} catch {
				/* selectStore가 실패로 이미 세션을 비웠음 */
			}
		}
		restored = true;
	}

	$effect(() => {
		if (!restored) return;
		// 로그아웃하면 토큰과 세션이 함께 비워진다
		if (redirectTo) goto(getAccessToken() ? redirectTo : '/login');
		else checked = true;
	});

	$effect(() => {
		if (checked) untrack(setupPushNotifications);
	});

	/** 알림을 받을 매장·사람. 바뀌면 바로 새로 받고 폴링을 다시 시작한다 */
	const pollingKey = $derived(checked && $session.storeId ? `${$session.storeId}:${$session.ticketId}` : null);
	$effect(() => {
		if (!pollingKey) return;
		untrack(startPolling);
		return stopPolling;
	});

	/** 탭이 열려 있는 동안(포그라운드) 도착한 푸시는 서비스워커가 아니라 여기서 받는다 —
	 * 클릭 가능한 토스트로 띄우고, 누르면 해당 알람으로 이동한다(다른 매장 것이면 그 매장으로
	 * 전환까지 goToPushAlarm이 처리한다). */
	let stopForegroundListener = () => {};
	onMount(async () => {
		stopForegroundListener = await onForegroundAlarmPush((payload) => {
			const title = payload.notification?.title || '새 알림';
			showToast(title, { onClick: () => goToPushAlarm(payload.data || {}) });
		});
	});

	onDestroy(() => stopForegroundListener());

	const title = $derived(titleFor(page.url.pathname));
</script>

{#if checked}
	<Shell {owner} {title}>
		<!-- 보는 사람(테스트 멤버)이 바뀌면 화면을 새로 마운트해 그 사람 기준으로 다시 불러온다 -->
		{#key $session.ticketId}
			{@render children?.()}
		{/key}
	</Shell>
{/if}
