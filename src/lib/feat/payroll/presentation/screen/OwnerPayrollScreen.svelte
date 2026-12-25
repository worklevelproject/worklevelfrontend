<script>
	import { onMount } from 'svelte';
	import { won } from '$lib/core/util/format.js';
	import { DEDUCTION_TYPE } from '$lib/core/util/labels.js';
	import { createStorePayroll } from '../state/storePayroll.svelte.js';

	const payroll = createStorePayroll();
	const status = payroll.status;
	onMount(payroll.load);
</script>

<svelte:head><title>급여 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div>
		<div class="eyebrow">
			이번달 실제 출퇴근 기록 기준 수당(기본·야간·휴일)·주휴수당 합계예요. 공제는 직원 상세에서 정한 직원별 공제 방식으로 계산돼요.
		</div>
		<h1>급여</h1>
	</div>
</div>

{#if status.loading}
	<div class="empty">불러오는 중…</div>
{:else if status.error}
	<div class="empty">{status.error}</div>
{:else}
	<div class="tiles">
		<div class="tile"><b class="num" style="font-size:22px">{won(payroll.total.net)}</b><span>실지급 합계 · {payroll.rows.length}명</span></div>
		<div class="tile"><b class="num" style="font-size:22px">{won(payroll.total.gross)}</b><span>지급 총액</span></div>
		<div class="tile"><b class="num" style="font-size:22px">{won(payroll.total.ded)}</b><span>공제 합계</span></div>
	</div>
	<div class="paycard">
		{#each payroll.rows as { s, deduct, ded, net } (s.ticketId)}
			<div class="pay">
				<div class="h">
					<div class="avatar" style="width:30px;height:30px;font-size:11px">{s.alias?.slice(1)}</div>
					<div><b>{s.alias}</b><br /><span>시급 {s.hourlyWage?.toLocaleString()}원 · 이번달 {(s.totalWorkMinutes / 60).toFixed(1)}h</span></div>
				</div>
				<div class="amt">{won(net)}</div>
				<div class="ln"><span>수당 (기본·야간·휴일)</span><span>{won(s.totalPay)}</span></div>
				<div class="ln"><span>주휴수당</span><span>{won(s.weeklyAllowanceAmount)}</span></div>
				<div class="ln"><span>공제 ({DEDUCTION_TYPE[deduct] ?? deduct})</span><span>−{won(ded)}</span></div>
				<div class="ln tot"><span>실지급</span><span>{won(net)}</span></div>
			</div>
		{:else}
			<div class="empty">이번달 급여 대상 직원이 없어요</div>
		{/each}
	</div>
	<p class="tiny muted" style="margin-top:16px">
		수당·주휴수당은 실제 근무·출퇴근 기록 기준 계산값이에요. 공제 방식은 직원 상세에서 직원마다 바꿀 수 있고, 실제 지급 전 세무 담당자 확인을 권해요.
	</p>
{/if}
