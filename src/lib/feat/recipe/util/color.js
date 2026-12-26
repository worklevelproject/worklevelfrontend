const PALETTE = ['#5b3a25', '#c9a27a', '#d8b98c', '#3a2417', '#7f9b5a', '#e88c6a', '#6b4a35', '#e8a0a8'];

/** 사진 없는 레시피의 컵 아이콘 색 */
export const colorFor = (id) => PALETTE[id % PALETTE.length];
