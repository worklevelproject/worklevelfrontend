/**
 * 목록 조회 API가 공통으로 쓰는 PageResponse<T,S> 봉투({content, search, offset, limit,
 * totalCount, hasNext})용 "더보기" 페이징 헬퍼. 서버가 limit을 고정해두고 offset만 받으므로,
 * 화면은 offset 상태만 들고 있다가 다 못 채운 페이지(hasNext=true)일 때만 "더보기" 버튼을 보여주면
 * 된다(무한스크롤·페이지번호 아님).
 *
 * 사용 예:
 *   const notices = createPagedList((offset) => getNotices($session.storeId, offset));
 *   onMount(() => notices.load());
 *   ...
 *   {#each notices.items as n (n.id)}...{/each}
 *   {#if notices.hasNext}<button onclick={notices.loadMore}>더보기</button>{/if}
 *
 * offset 방식이라 보는 사이 새 항목이 생기면 다음 페이지에 이미 받은 항목이 또 올 수 있다. keyOf로 같은
 * 항목을 걸러내므로, 화면의 `{#each}` key와 같은 값을 넘긴다(기본은 id).
 * @param {(offset: number) => Promise<any>} fetchPage
 * @param {(item: any) => string | number} [keyOf]
 */
export function createPagedList(fetchPage, keyOf = (item) => item.id) {
	let items = $state([]);
	let hasNext = $state(false);
	let loading = $state(false);
	let offset = 0;

	/** 처음부터(offset=0) 다시 불러온다. 탭 전환/필터 변경/새로고침 시 사용. */
	async function load() {
		loading = true;
		try {
			const page = await fetchPage(0);
			items = page.content;
			hasNext = page.hasNext;
			offset = page.content.length;
		} finally {
			loading = false;
		}
	}

	/** 다음 페이지를 이어 붙인다. hasNext가 false거나 이미 로딩 중이면 아무것도 안 한다. */
	async function loadMore() {
		if (!hasNext || loading) return;
		loading = true;
		try {
			const page = await fetchPage(offset);
			const have = new Set(items.map(keyOf));
			items = [...items, ...page.content.filter((item) => !have.has(keyOf(item)))];
			hasNext = page.hasNext;
			offset += page.content.length;
		} finally {
			loading = false;
		}
	}

	return {
		get items() {
			return items;
		},
		get hasNext() {
			return hasNext;
		},
		get loading() {
			return loading;
		},
		load,
		loadMore
	};
}
