<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { session } from '$lib/feat/auth/presentation/state/session.js';
	import { getEmployeeStats, getEmployees, getInviteCode } from '$lib/feat/store/data/storeApi.js';
	import { DOC_EXPIRY_STATUS, JOB_ROLE, daysLabel, docPillClass } from '$lib/core/util/labels.js';
	import { won } from '$lib/core/util/format.js';
	import { confirmBox } from '$lib/core/state/confirm.js';
	import { showToast } from '$lib/core/state/toast.js';

	let activeTab = $state(true);
	let list = $state(/** @type {any[]} */ ([]));
	let sortKey = $state('alias');
	let loading = $state(true);
	/** 직원이 시작 화면에서 입력할 매장 초대 코드(버튼을 눌렀을 때만 불러온다) */
	let inviteCode = $state('');

	async function showInviteCode() {
		try {
			inviteCode = inviteCode || (await getInviteCode($session.storeId)).inviteCode;
			await navigator.clipboard?.writeText(inviteCode).then(
				() => showToast('초대 코드를 복사했어요'),
				() => {}
			);
		} catch (e) {
			showToast(e?.message || '초대 코드를 불러오지 못했어요');
		}
	}

	async function load() {
		loading = true;
		try {
			const [stats, emps] = await Promise.all([getEmployeeStats($session.storeId, activeTab), getEmployees($session.storeId)]);
			// 통계 응답엔 기본 근무 요일이 없어 직원 목록과 ticketId로 합친다
			const days = new Map(emps.map((e) => [e.ticketId, e.availableDays]));
			list = stats.content.map((s) => ({ ...s, availableDays: days.get(s.ticketId) ?? null }));
		} finally {
			loading = false;
		}
	}
	onMount(load);

	function showTab(active) {
		if (active === activeTab) return;
		activeTab = active;
		load();
	}

	const sorted = $derived(
		[...list].sort((a, b) => {
			if (sortKey === 'alias') return a.alias.localeCompare(b.alias);
			if (sortKey === 'hours') return b.confirmedWorkMinutes - a.confirmedWorkMinutes;
			if (sortKey === 'ontime') return b.onTimeRate - a.onTimeRate;
			return a.workStartDate?.localeCompare(b.workStartDate || '') || 0;
		})
	);
</script>

<svelte:head><title>직원 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div>
		<div class="eyebrow">직원 {list.length}명</div>
		<h1>직원</h1>
	</div>
	<div class="acts">
		<div class="seg lg">
			<button class={activeTab ? 'on' : ''} onclick={() => showTab(true)}>일하는 중</button>
			<button class={!activeTab ? 'on' : ''} onclick={() => showTab(false)}>그만둔 직원</button>
		</div>
		<button class="btn o" onclick={showInviteCode} title="직원은 시작 화면에서 이 코드로 참여해요">{inviteCode ? `초대 코드 ${inviteCode}` : '초대 코드'}</button>
	</div>
</div>

{#if loading}
	<div class="empty">불러오는 중…</div>
{:else}
	<table class="tbl">
		<thead>
			<tr>
				<th class="sort" onclick={() => (sortKey = 'alias')}>직원</th>
				<th>직무</th>
				<th>기본 근무</th>
				<th>시급</th>
				<th class="sort" onclick={() => (sortKey = 'start')}>입사</th>
				<th class="sort" onclick={() => (sortKey = 'hours')}>확인된 시간</th>
				<th class="sort" onclick={() => (sortKey = 'ontime')}>정시출근</th>
				<th>이번 주</th>
				<th>계약서</th>
				<th>보건증</th>
				<th></th>
			</tr>
		</thead>
		<tbody>
			{#each sorted as p (p.ticketId)}
				<tr class="click" onclick={() => goto(`/owner/staff/${p.ticketId}`)}>
					<td><div class="who"><div class="avatar">{p.alias?.slice(1)}</div><span class="t">{p.alias}</span></div></td>
					<td>{JOB_ROLE[p.jobRole] || p.jobRole}</td>
					<td class="num">{activeTab ? daysLabel(p.availableDays) : '—'}</td>
					<td class="num">{p.hourlyWage?.toLocaleString() || '—'}원</td>
					<td class="num">{p.workStartDate || '—'}</td>
					<td class="num">{(p.confirmedWorkMinutes / 60).toFixed(0)}h</td>
					<td class="num">{p.onTimeRate?.toFixed(0)}%</td>
					<td class="num">{(p.weeklyWorkMinutes / 60).toFixed(1)}h</td>
					<td><span class="pill {docPillClass(p.contractStatus)}">{DOC_EXPIRY_STATUS[p.contractStatus]}</span></td>
					<td><span class="pill {docPillClass(p.healthCertificateStatus)}">{DOC_EXPIRY_STATUS[p.healthCertificateStatus]}</span></td>
					<td><span class="link">자세히 →</span></td>
				</tr>
			{:else}
				<tr><td colspan="11"><div class="empty">아직 없어요</div></td></tr>
			{/each}
		</tbody>
	</table>
{/if}
