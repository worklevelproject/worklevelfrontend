<script>
	import { onMount } from 'svelte';
	import { openDrawer } from '$lib/core/state/drawer.js';
	import { dueLabel } from '$lib/core/util/date.js';
	import { CONTENT_TYPE, TASK_STATUS, taskStatusPillClass } from '$lib/core/util/labels.js';
	import { session } from '$lib/feat/auth/presentation/state/session.js';
	import TaskAnswerDrawer from '../drawer/TaskAnswerDrawer.svelte';
	import { createTaskList } from '../state/taskList.svelte.js';

	const { list: tasks, status, load } = createTaskList();
	onMount(load);

	// 내게 배정된 것만 클라이언트에서 필터(백엔드 목록 API가 담당자 필터를 안 받음) - "더보기"는
	// 전체 할 일 기준으로 다음 페이지를 이어 받으므로, 한 번에 안 보이던 내 할 일이 더보기 후에
	// 나타날 수 있다.
	const list = $derived(tasks.items.filter((t) => t.ticketId === $session.ticketId));

	function answer(t) {
		if (t.status !== 'PENDING') return;
		openDrawer(TaskAnswerDrawer, {
			taskId: t.id,
			title: t.title,
			contentType: t.contentType,
			dueDate: t.dueDate,
			onDone: load
		});
	}
</script>

<svelte:head><title>할 일 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div>
		<div class="eyebrow">사장님이 나에게 맡긴 할 일</div>
		<h1>할 일</h1>
	</div>
</div>

{#if status.loading}
	<div class="empty">불러오는 중…</div>
{:else if status.error}
	<div class="empty">{status.error}</div>
{:else}
	<table class="tbl">
		<thead><tr><th>할 일</th><th>언제까지</th><th>답하는 방법</th><th>상태</th><th></th></tr></thead>
		<tbody>
			{#each list as t (t.id)}
				<tr class={t.status === 'PENDING' ? 'click' : ''} onclick={() => answer(t)}>
					<td><span class="t">{t.title}</span></td>
					<td class="num">{dueLabel(t.dueDate)}</td>
					<td><span class="kind">{CONTENT_TYPE[t.contentType]}</span></td>
					<td><span class="pill {taskStatusPillClass(t.status)}">{TASK_STATUS[t.status]}</span></td>
					<td>{#if t.status === 'PENDING'}<span class="link">답하기 →</span>{/if}</td>
				</tr>
			{:else}
				<tr><td colspan="5"><div class="empty">아직 맡겨진 할 일이 없어요.</div></td></tr>
			{/each}
		</tbody>
	</table>
	{#if tasks.hasNext}<button class="btn s" style="margin-top:10px" onclick={tasks.loadMore}>더보기</button>{/if}
{/if}
