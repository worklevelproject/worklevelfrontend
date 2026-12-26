let seq = 0;

/** 서버 id가 없는 입력 행(재료, 순서, 근무 칸 등)에 붙일 `{#each}`용 key. 화면에서만 쓰고 서버로는 보내지 않는다. */
export const nextRowKey = () => ++seq;
