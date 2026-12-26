import { get } from 'svelte/store';
import { createAsyncState } from '$lib/core/state/asyncState.svelte.js';
import { createPagedList } from '$lib/core/util/pagedList.svelte.js';
import { session } from '$lib/feat/auth/presentation/state/session.js';
import { getTasks } from '$lib/feat/task/data/taskApi.js';

/** 매장 전체 할 일 목록. 점주·직원 화면이 함께 쓴다(화면마다 새로 만든다). */
export function createTaskList() {
	const list = createPagedList((offset) => getTasks(get(session).storeId, offset));
	const status = createAsyncState(list.load);
	return { list, status, load: status.load };
}
