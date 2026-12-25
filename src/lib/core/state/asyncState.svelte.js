/**
 * 화면 상태(presentation/state)가 공통으로 쓰는 로딩·에러 처리. 성공하면 fn이 자기 상태에 결과를
 * 담고, 실패하면 여기서 error 문구로 바꾼다. 화면은 loading / error만 보고 그린다.
 * @param {() => Promise<any>} fn
 */
export function createAsyncState(fn) {
	let loading = $state(true);
	let error = $state('');

	async function load() {
		loading = true;
		error = '';
		try {
			await fn();
		} catch (e) {
			error = e?.message || '불러오기에 실패했어요';
		} finally {
			loading = false;
		}
	}

	return {
		get loading() {
			return loading;
		},
		get error() {
			return error;
		},
		load
	};
}
