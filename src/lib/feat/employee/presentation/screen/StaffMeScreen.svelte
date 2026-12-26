<script>
	import { onMount } from 'svelte';
	import { session } from '$lib/feat/auth/presentation/state/session.js';
	import { getMyProfile, updateMyAlias } from '$lib/feat/store/data/storeApi.js';
	import { getList as getDocList } from '$lib/feat/contract/data/contractDocumentApi.js';
	import { getMyAttendanceHistory } from '$lib/feat/attendance/data/attendanceApi.js';
	import { openDrawer } from '$lib/core/state/drawer.js';
	import { showToast } from '$lib/core/state/toast.js';
	import { DOCUMENT_TYPE, ATTENDANCE_STATUS, JOB_ROLE, daysLabel, attendancePillClass } from '$lib/core/util/labels.js';
	import { fmt, toHM } from '$lib/core/util/date.js';
	import { createPagedList } from '$lib/core/util/pagedList.svelte.js';
	import ContractDocDrawer from '$lib/feat/contract/presentation/drawer/ContractDocDrawer.svelte';
	import ContractDocViewDrawer from '$lib/feat/contract/presentation/drawer/ContractDocViewDrawer.svelte';
	import CorrectionDrawer from '$lib/feat/attendance/presentation/drawer/CorrectionDrawer.svelte';

	let profile = $state(/** @type {any} */ (null));
	let docs = $state(/** @type {any[]} */ ([]));
	let editingAlias = $state(false);
	let aliasInput = $state('');

	// 실제 체크인/아웃 시각·근무시간이 담긴 본인 출퇴근 이력(신규 API) - "최근 근무"에 씀.
	const history = createPagedList((offset) => getMyAttendanceHistory($session.storeId, { offset }), (a) => a.workAssignmentId);

	async function load() {
		const [p, dl] = await Promise.all([getMyProfile($session.storeId), getDocList($session.ticketId), history.load()]);
		profile = p;
		docs = dl;
		aliasInput = p.alias;
	}
	onMount(load);

	async function saveAlias() {
		if (!aliasInput.trim()) return;
		await updateMyAlias($session.storeId, aliasInput.trim());
		await session.selectStore($session.storeId);
		editingAlias = false;
		showToast('바꿨어요');
		load();
	}

	function correctFor(a) {
		openDrawer(CorrectionDrawer, { workAssignmentId: a.workAssignmentId, date: a.workDate, onDone: load });
	}
</script>

<svelte:head><title>내 정보 · WORKLEVEL</title></svelte:head>

{#if !profile}
	<div class="empty">불러오는 중…</div>
{:else}
	<div class="hdr">
		<div style="display:flex;gap:16px;align-items:center">
			<div class="avatar lg">{profile.alias?.slice(1)}</div>
			<div><div class="eyebrow">{JOB_ROLE[profile.jobRole] || profile.jobRole} · 입사 {profile.workStartDate || '—'} · 기본 근무 {daysLabel(profile.availableDays)} · {$session.storeName}</div><h1>{profile.alias}</h1></div>
		</div>
		<div class="acts"><a class="btn s" href="/staff/welcome">개인정보</a><button class="btn o" onclick={() => (editingAlias = !editingAlias)}>표시 이름 바꾸기</button></div>
	</div>

	{#if editingAlias}
		<div class="f" style="max-width:300px"><label>이 매장에서 보일 이름</label><input bind:value={aliasInput} /></div>
		<button class="btn p sm" onclick={saveAlias}>저장</button>
	{/if}

	<div class="cols">
		<div>
			<div class="sec">
				<div class="sec-h"><h3>최근 근무</h3></div>
				<table class="tbl">
					<thead><tr><th>날짜</th><th>예정</th><th>실제 출퇴근</th><th>상태</th><th></th></tr></thead>
					<tbody>
						{#each history.items as a (a.workAssignmentId)}
							<tr>
								<td class="t">{fmt(a.workDate)}{#if a.isHoliday}<span class="hol-tag">{a.holidayName || '휴일'}</span>{/if}</td>
								<td class="num">{toHM(a.workStartTime)}–{toHM(a.workEndTime)}</td>
								<td class="num">{a.checkIn ? toHM(a.checkInTime) : '—'}{a.checkOut ? ' → ' + toHM(a.checkOutTime) : ''}</td>
								<td><span class="pill {attendancePillClass(a.status)}">{ATTENDANCE_STATUS[a.status] || a.status}</span></td>
								<td><button class="link" onclick={() => correctFor(a)}>기록 고치기</button></td>
							</tr>
						{:else}
							<tr><td colspan="5"><div class="empty">기록이 없어요</div></td></tr>
						{/each}
					</tbody>
				</table>
				{#if history.hasNext}<button class="btn s" style="margin-top:10px" onclick={history.loadMore}>더보기</button>{/if}
			</div>
		</div>
		<div>
			<div class="sec">
				<div class="sec-h"><h3>서류</h3><button class="link b" onclick={() => openDrawer(ContractDocDrawer, { ticketId: $session.ticketId, onDone: load })}>등록</button></div>
				{#each docs as d (d.contractDocumentId)}
					<button class="doc" onclick={() => openDrawer(ContractDocViewDrawer, { ticketId: $session.ticketId, contractDocumentId: d.contractDocumentId })}><div><div class="t">{DOCUMENT_TYPE[d.documentType] || d.documentType}</div><div class="s">만료 {d.expiryDate}</div></div></button>
				{:else}
					<div class="empty">등록된 서류가 없어요</div>
				{/each}
			</div>
		</div>
	</div>
{/if}
