<script>
	import { onMount } from 'svelte';
	import ProtectedThumb from '$lib/feat/global/ProtectedThumb.svelte';
	import { colorFor } from '$lib/feat/recipe/util/color.js';
	import { createRecipeList } from '../state/recipeList.svelte.js';

	const { list, status, load } = createRecipeList();
	onMount(load);
</script>

<svelte:head><title>레시피 · WORKLEVEL</title></svelte:head>

<div class="hdr">
	<div>
		<div class="eyebrow">메뉴 {list.items.length}종</div>
		<h1>레시피</h1>
	</div>
	<div class="acts"><a class="btn p" href="/owner/recipes/new">레시피 추가</a></div>
</div>

{#if status.loading}
	<div class="empty">불러오는 중…</div>
{:else if status.error}
	<div class="empty">{status.error}</div>
{:else}
	<div class="menu">
		<a class="add" href="/owner/recipes/new"><b>+</b>레시피 추가<span class="tiny">사진 · 재료 · 순서</span></a>
		{#each list.items as r (r.id)}
			<a href={`/owner/recipes/${r.id}`}>
				<div class="cup"><ProtectedThumb s3FileId={r.thumbnailS3FileId} color={colorFor(r.id)} /></div>
				<div class="cap"><b>{r.content?.nameKo}</b><span>{r.content?.nameEn}</span></div>
			</a>
		{/each}
	</div>
	{#if list.hasNext}<button class="btn s" style="margin-top:10px" onclick={list.loadMore}>더보기</button>{/if}
{/if}
