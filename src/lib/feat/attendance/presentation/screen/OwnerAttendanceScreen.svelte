<script>
	import { onMount } from 'svelte';
	import { openDrawer } from '$lib/core/state/drawer.js';
	import { toHM, fmtS, hh } from '$lib/core/util/date.js';
	import { ATTENDANCE_STATUS, attendancePillClass } from '$lib/core/util/labels.js';
	import ReviveNoShowDrawer from '../drawer/ReviveNoShowDrawer.svelte';
	import { createStoreAttendance } from '../state/storeAttendance.svelte.js';

	let tab = $state('today');
	const attendance = createStoreAttendance();
	const { corrections, status } = attendance;
	onMount(attendance.load);

	const isLate = (a) => a.checkIn && a.checkInTime && hh(toHM(a.checkInTime)) - hh(toHM(a.workStartTime)) > 10 / 60;

	function revive(a) {
		openDrawer(ReviveNoShowDrawer, { workAssignmentId: a.workAssignmentId, date: a.workDate, onDone: attendance.load });
	}
</script>

<svelte:head><title>출퇴근 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div>
		<div class="eyebrow">출근 허용 오차 ±10분 (백엔드 고정값)</div>
		<h1>출퇴근</h1>
	</div>
	<div class="acts">
		<div class="seg lg">
			<button class={tab === 'today' ? 'on' : ''} onclick={() => (tab = 'today')}>오늘</button>
			<button class={tab === 'week' ? 'on' : ''} onclick={() => (tab = 'week')}>이번 주 기록</button>
			<button class={tab === 'corr' ? 'on' : ''} onclick={() => (tab = 'corr')}>정정 요청 {attendance.pendingCorrections.length}</button>
		</div>
	</div>
</div>

{#if status.loading}
	<div class="empty">불러오는 중…</div>
{:else if status.error}
	<div class="empty">{status.error}</div>
{:else if tab === 'today'}
	<div class="stat">
		<button><b class="num">{attendance.todays.length}</b><span>오늘 나오는 직원</span></button>
		<button class="in"><b class="num">{attendance.todays.filter((a) => a.status === 'WORKING').length}</b><span>일하는 중</span></button>
		<button><b class="num">{attendance.todays.filter((a) => a.status === 'LEFT').length}</b><span>퇴근함</span></button>
		<button class="late"><b class="num">{attendance.todays.filter(isLate).length}</b><span>지각</span></button>
		<button class="abs"><b class="num">{attendance.todays.filter((a) => a.status === 'NO_SHOW').length}</b><span>안 옴</span></button>
	</div>
	<table class="tbl">
		<thead><tr><th>직원</th><th>예정</th><th>출근</th><th>퇴근</th><th>일한 시간</th><th>상태</th></tr></thead>
		<tbody>
			{#each attendance.todays as a (a.workAssignmentId)}
				<tr>
					<td><div class="who"><div class="avatar">{a.alias?.slice(1)}</div><span class="t">{a.alias}</span>{#if a.isHoliday}<span class="hol-tag">{a.holidayName || '휴일'}</span>{/if}</div></td>
					<td class="num">{toHM(a.workStartTime)}–{toHM(a.workEndTime)}</td>
					<td class="num">{a.checkIn ? toHM(a.checkInTime) : '—'}</td>
					<td class="num">{a.checkOut ? toHM(a.checkOutTime) : '—'}</td>
					<td class="num">{a.checkOut ? (a.workMinutes / 60).toFixed(1) + 'h' : '—'}</td>
					<td>
						<span class="pill {attendancePillClass(a.status)}">{ATTENDANCE_STATUS[a.status] || a.status}</span>
						{#if a.status === 'NO_SHOW'}
							<button class="btn s sm" style="margin-left:6px" onclick={() => revive(a)}>결근 복구</button>
						{/if}
					</td>
				</tr>
			{:else}
				<tr><td colspan="6"><div class="empty">오늘 근무가 없어요</div></td></tr>
			{/each}
		</tbody>
	</table>
{:else if tab === 'week'}
	<table class="tbl">
		<thead><tr><th>날짜</th><th>직원</th><th>예정</th><th>출근</th><th>퇴근</th><th>일한 시간</th><th>상태</th></tr></thead>
		<tbody>
			{#each attendance.items as a (a.workAssignmentId)}
				<tr>
					<td class="num">{fmtS(a.workDate)}{#if a.isHoliday}<span class="hol-tag">{a.holidayName || '휴일'}</span>{/if}</td>
					<td><div class="who"><div class="avatar" style="width:28px;height:28px;font-size:11px">{a.alias?.slice(1)}</div>{a.alias}</div></td>
					<td class="num">{toHM(a.workStartTime)}–{toHM(a.workEndTime)}</td>
					<td class="num">{a.checkIn ? toHM(a.checkInTime) : '—'}</td>
					<td class="num">{a.checkOut ? toHM(a.checkOutTime) : '—'}</td>
					<td class="num">{a.checkOut ? (a.workMinutes / 60).toFixed(1) + 'h' : '—'}</td>
					<td>
						<span class="pill {attendancePillClass(a.status)}">{ATTENDANCE_STATUS[a.status] || a.status}</span>
						{#if a.status === 'NO_SHOW'}
							<button class="btn s sm" style="margin-left:6px" onclick={() => revive(a)}>결근 복구</button>
						{/if}
					</td>
				</tr>
			{:else}
				<tr><td colspan="7"><div class="empty">이번 주 기록이 없어요</div></td></tr>
			{/each}
		</tbody>
	</table>
{:else}
	<div class="rows" style="max-width:760px">
		{#each corrections.items as c (c.workAssignmentId)}
			<div class="row">
				<div class="avatar">{c.alias?.slice(1)}</div>
				<div class="main">
					<div class="t">{c.alias} · {fmtS(c.workStartTime.slice(0, 10))}</div>
					<div class="s">
						{c.checkInTime ? toHM(c.checkInTime) : '—'}–{c.checkOutTime ? toHM(c.checkOutTime) : '—'} →
						<b style="color:var(--carbon)">
							{c.proposedCheckInTime ? toHM(c.proposedCheckInTime) : (c.checkInTime ? toHM(c.checkInTime) : '—')}–{c.proposedCheckOutTime ? toHM(c.proposedCheckOutTime) : (c.checkOutTime ? toHM(c.checkOutTime) : '—')}
						</b>
						· {c.correctionReason || '사유 없음'}
					</div>
				</div>
				<div class="right">
					{#if !c.resolved}
						<button class="btn s sm" onclick={() => attendance.rejectCorrection(c.workAssignmentId)}>그대로</button>
						<button class="btn p sm" onclick={() => attendance.confirmCorrection(c.workAssignmentId)}>고쳐주기</button>
					{:else}
						<span class="pill off">처리됨</span>
					{/if}
				</div>
			</div>
		{:else}
			<div class="empty">요청이 없어요</div>
		{/each}
		{#if corrections.hasNext}<button class="btn s" style="margin-top:10px" onclick={corrections.loadMore}>더보기</button>{/if}
	</div>
{/if}
