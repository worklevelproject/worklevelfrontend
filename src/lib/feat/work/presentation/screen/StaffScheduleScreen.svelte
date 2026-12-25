<script>
	import { onMount } from 'svelte';
	import { session } from '$lib/feat/auth/presentation/state/session.js';
	import { getWorks } from '$lib/feat/work/data/workApi.js';
	import { getHolidays } from '$lib/feat/work/data/holidayApi.js';
	import { mondayOf, addDays, todayISO, weekOf, toHM, dateOf } from '$lib/core/util/date.js';
	import { shiftLabel, holidayNameOf } from '$lib/core/util/labels.js';
	import { createPagedList } from '$lib/core/util/pagedList.svelte.js';

	let weekOffset = $state(0);
	let loading = $state(true);
	let error = $state('');
	let holidays = $state(/** @type {Record<string, string>} */ ({}));

	const baseMonday = mondayOf(todayISO());
	const monday = $derived(addDays(baseMonday, weekOffset * 7));
	const ws = $derived(weekOf(monday));
	const today = todayISO();

	// 한 달 치를 offset 페이징으로 받는다 - 이번 주가 속한 달에 근무가 10건을 넘으면
	// "더보기"로 이어 받는다.
	const works = createPagedList((offset) => {
		const m = dateOf(monday);
		return getWorks($session.storeId, { year: m.getFullYear(), month: m.getMonth() + 1, offset });
	});

	async function load() {
		loading = true;
		error = '';
		try {
			await Promise.all([works.load(), loadHolidays()]);
		} catch (e) {
			error = e?.message || '불러오기에 실패했어요';
		} finally {
			loading = false;
		}
	}
	/** 이번 주의 법정공휴일 이름. 실패해도 근무표는 그대로 보여준다 */
	async function loadHolidays() {
		try {
			const list = await getHolidays(monday, addDays(monday, 6));
			holidays = Object.fromEntries(list.map((h) => [h.date, holidayNameOf(h)]).filter(([, n]) => n));
		} catch {
			holidays = {};
		}
	}
	onMount(load);

	function showWeek(offset) {
		weekOffset = offset;
		load();
	}

	function worksOf(iso) {
		return works.items.filter((w) => w.startTime?.slice(0, 10) === iso);
	}
</script>

<svelte:head><title>근무표 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div><div class="eyebrow">우리 매장 전체 · 진한 테두리가 내 근무예요</div><h1>근무표</h1></div>
	<div class="acts">
		<button class="btn s" onclick={() => showWeek(weekOffset - 1)}>‹ 지난주</button>
		<button class="btn s" disabled={weekOffset === 0} onclick={() => showWeek(0)}>이번 주</button>
		<button class="btn s" onclick={() => showWeek(weekOffset + 1)}>다음 주 ›</button>
	</div>
</div>

{#if loading}
	<div class="empty">불러오는 중…</div>
{:else if error}
	<div class="empty">{error}</div>
{:else}
	<div class="week">
		{#each ws as w (w.iso)}
			<div class="day {w.iso === today ? 'today' : ''} {holidays[w.iso] ? 'hol' : ''}">
				<div class="dh"><b>{w.n}</b><small>{w.d}{w.iso === today ? ' · 오늘' : ''}</small></div>
				{#if holidays[w.iso]}<div class="holn">{holidays[w.iso]}</div>{/if}
				{#each worksOf(w.iso) as work (work.id)}
					<div class="blk" style={work.assigned ? 'outline:1.5px solid var(--carbon)' : ''}>
						<div class="tm">{toHM(work.startTime)}–{toHM(work.endTime)}</div>
						<div class="nm">{shiftLabel(work)} 근무</div>
						<div class="rs">
							{#each work.workers ?? [] as wr, i (wr.ticketId)}{i ? ', ' : ''}<span style={wr.ticketId === $session.ticketId ? 'color:var(--blue)' : ''}>{wr.alias}</span>{:else}아직 없음{/each}
						</div>
					</div>
				{/each}
			</div>
		{/each}
	</div>
	{#if works.hasNext}<button class="btn s" style="margin-top:10px" onclick={works.loadMore}>더보기</button>{/if}
{/if}
