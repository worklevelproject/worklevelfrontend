import { get } from 'svelte/store';
import { createAsyncState } from '$lib/core/state/asyncState.svelte.js';
import { createPagedList } from '$lib/core/util/pagedList.svelte.js';
import { session } from '$lib/feat/auth/presentation/state/session.js';
import { getManualItems } from '$lib/feat/recipe/data/manualItemApi.js';

/** 레시피 목록. 점주·직원 화면이 함께 쓴다(화면마다 새로 만든다). */
export function createRecipeList() {
	const list = createPagedList((offset) => getManualItems(get(session).storeId, 'RECIPE', offset));
	const status = createAsyncState(list.load);
	return { list, status, load: status.load };
}
