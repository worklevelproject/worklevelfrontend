import { get } from 'svelte/store';
import { createAsyncState } from '$lib/core/state/asyncState.svelte.js';
import { showToast } from '$lib/core/state/toast.js';
import { todayISO } from '$lib/core/util/date.js';
import { createPagedList } from '$lib/core/util/pagedList.svelte.js';
import { getAttendance } from '$lib/feat/attendance/data/dashboardApi.js';
import { session } from '$lib/feat/auth/presentation/state/session.js';
import { getAttendanceCorrections, confirmAttendanceCorrection, rejectAttendanceCorrection } from '$lib/feat/work/data/workApi.js';

/** 이번 주 출퇴근 기록과 정정 요청(점주). */
export function createStoreAttendance() {
	const today = todayISO();
	let items = $state(/** @type {any[]} */ ([]));
	const corrections = createPagedList(
		(offset) => getAttendanceCorrections(get(session).storeId, offset),
		(c) => c.workAssignmentId
	);
	const status = createAsyncState(async () => {
		const [att] = await Promise.all([getAttendance(get(session).storeId, today), corrections.load()]);
		items = att;
	});

	const todays = $derived(items.filter((a) => a.workDate === today));
	const pendingCorrections = $derived(corrections.items.filter((c) => !c.resolved));

	/** 정정 요청을 처리하고 목록을 다시 불러온다 */
	async function resolve(request, workAssignmentId, doneMessage) {
		try {
			await request(get(session).storeId, workAssignmentId);
			showToast(doneMessage);
			status.load();
		} catch (e) {
			showToast(e?.message || '실패했어요');
		}
	}

	return {
		corrections,
		status,
		load: status.load,
		get items() {
			return items;
		},
		get todays() {
			return todays;
		},
		get pendingCorrections() {
			return pendingCorrections;
		},
		confirmCorrection: (id) => resolve(confirmAttendanceCorrection, id, '고쳐줬어요'),
		rejectCorrection: (id) => resolve(rejectAttendanceCorrection, id, '그대로 두었어요')
	};
}
