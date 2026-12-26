import { refreshAccessToken } from '$lib/core/network/client.js';

/**
 * 새로고침 직후처럼 accessToken이 메모리에 없을 때, refreshToken 쿠키로 조용히 복구를 시도한다.
 * @returns {Promise<boolean>} 복구 성공 여부
 */
export async function tryRestoreSession() {
	try {
		await refreshAccessToken();
		return true;
	} catch {
		return false;
	}
}
