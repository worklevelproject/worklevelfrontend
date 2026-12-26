<script>
	import { page } from '$app/state';
	import OwnerRecipeDetailScreen from '$lib/feat/recipe/presentation/screen/OwnerRecipeDetailScreen.svelte';
</script>

<!-- 등록하면 /new → /[id]로 라우트가 재사용되므로 id마다 화면을 새로 만든다 -->
{#key page.params.id}
	<OwnerRecipeDetailScreen id={page.params.id} />
{/key}
