<script>
	import DrawerShell from '$lib/feat/global/DrawerShell.svelte';
	import { session } from '$lib/feat/auth/presentation/state/session.js';
	import { createNotice, updateNotice } from '$lib/feat/notice/data/noticeApi.js';
	import { closeDrawer } from '$lib/core/state/drawer.js';
	import { showToast } from '$lib/core/state/toast.js';
	import { TIME_TYPE } from '$lib/core/util/labels.js';
	import { onMount } from 'svelte';
	import { DEFAULT_STORE_HOURS, loadStoreHours, hoursOn, timeTypeFor } from '$lib/feat/store/util/storeHours.js';
	import { nextRowKey } from '$lib/core/util/rowKey.js';
	import { todayISO } from '$lib/core/util/date.js';

	/** @type {{notice?: {id:number, title:string, content:string}, onDone?: () => void}} */
	let { notice, onDone } = $props();

	let title = $state(notice?.title || '');
	let body = $state(notice?.content || '');
	// 공지 종류와 근무 칸은 만들 때만 정한다(수정은 제목/내용만 가능)
	let type = $state('NORMAL');
	let slots = $state([newSlot()]);
	let saving = $state(false);
	let err = $state('');

	function newSlot() {
		return { key: nextRowKey(), date: todayISO(), startTime: '09:00', endTime: '18:00', capacity: 1 };
	}
	// 근무 칸의 시간대도 근무 넣기처럼 운영 시간대(평일/주말)와 비교해 자동으로 정한다
	let hours = $state(DEFAULT_STORE_HOURS);
	onMount(async () => (hours = await loadStoreHours($session.storeId)));
	const slotType = (s) => timeTypeFor(hoursOn(hours, s.date), s.startTime, s.endTime);

	function addSlot() {
		slots = [...slots, newSlot()];
	}
	function removeSlot(key) {
		slots = slots.filter((s) => s.key !== key);
	}

	async function submit() {
		if (!title.trim()) return (err = '제목을 적어 주세요');
		if (!notice && type === 'WORK_PROPOSAL' && !slots.length) return (err = '근무 칸을 하나 이상 넣어 주세요');
		saving = true;
		err = '';
		try {
			if (notice) {
				await updateNotice($session.storeId, notice.id, { title: title.trim(), content: body.trim() });
			} else {
				await createNotice($session.storeId, {
					title: title.trim(),
					content: body.trim(),
					type,
					slots:
						type === 'WORK_PROPOSAL'
							? slots.map((s) => ({
									startTime: `${s.date}T${s.startTime}:00`,
									endTime: `${s.date}T${s.endTime}:00`,
									timeType: slotType(s),
									capacity: Number(s.capacity) || 1
								}))
							: []
				});
			}
			showToast('보냈어요');
			closeDrawer();
			onDone?.();
		} catch (e) {
			err = e?.message || '실패했어요';
		} finally {
			saving = false;
		}
	}
</script>

<DrawerShell title={notice ? '공지 수정' : '공지 쓰기'}>
	{#snippet children()}
		{#if !notice}
			<div class="f">
				<label>종류</label>
				<div class="opts">
					<button class={type === 'NORMAL' ? 'on' : ''} onclick={() => (type = 'NORMAL')}>일반 공지</button>
					<button class={type === 'WORK_PROPOSAL' ? 'on' : ''} onclick={() => (type = 'WORK_PROPOSAL')}>근무 제안</button>
				</div>
			</div>
		{/if}
		<div class="f"><label>제목</label><input bind:value={title} placeholder="예: 신메뉴 출시 · 레시피 확인 필수" autofocus /></div>
		<div class="f"><label>내용</label><textarea bind:value={body} style="height:140px" placeholder="직원에게 전할 말"></textarea></div>
		{#if !notice && type === 'WORK_PROPOSAL'}
			<div class="f">
				<label>근무 칸 (먼저 지원한 직원이 바로 배정돼요)</label>
				{#each slots as s (s.key)}
					<div class="inline" style="margin-bottom:8px;flex-wrap:wrap">
						<input style="width:110px" bind:value={s.date} aria-label="날짜" />
						<input style="width:64px" bind:value={s.startTime} aria-label="시작" />
						<input style="width:64px" bind:value={s.endTime} aria-label="끝" />
						<span class="tiny muted">{TIME_TYPE[slotType(s)]}</span>
						<input style="width:56px" type="number" min="1" bind:value={s.capacity} aria-label="인원" />
						<span class="tiny muted">명</span>
						<button class="btn d sm" onclick={() => removeSlot(s.key)}>빼기</button>
					</div>
				{/each}
				<button class="btn s sm" onclick={addSlot}>+ 근무 칸 추가</button>
			</div>
		{/if}
		{#if err}<p class="f err">{err}</p>{/if}
	{/snippet}
	{#snippet foot()}
		<button class="btn s" onclick={closeDrawer}>취소</button>
		<button class="btn p" disabled={saving} onclick={submit}>보내기</button>
	{/snippet}
</DrawerShell>
