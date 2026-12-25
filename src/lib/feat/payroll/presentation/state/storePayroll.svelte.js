import { get } from 'svelte/store';
import { createAsyncState } from '$lib/core/state/asyncState.svelte.js';
import { session } from '$lib/feat/auth/presentation/state/session.js';
import { getStoreSalary } from '$lib/feat/payroll/data/costApi.js';

/** 매장 전체 이번달 급여(점주). 직원별 행과 합계를 만든다. */
export function createStorePayroll() {
	let salaries = $state(/** @type {any[]} */ ([]));
	const status = createAsyncState(async () => {
		salaries = await getStoreSalary(get(session).storeId);
	});

	// 공제액·실지급액까지 백엔드 계산값(직원별 공제 방식 deductionType 적용)
	const rows = $derived(
		salaries.map((s) => ({ s, gross: s.totalPay + s.weeklyAllowanceAmount, deduct: s.deductionType, ded: s.deductionAmount, net: s.netPay }))
	);
	const total = $derived(
		rows.reduce((a, { gross, ded, net }) => ({ gross: a.gross + gross, ded: a.ded + ded, net: a.net + net }), { gross: 0, ded: 0, net: 0 })
	);

	return {
		status,
		load: status.load,
		get rows() {
			return rows;
		},
		get total() {
			return total;
		}
	};
}
