import { getAccessToken, setAccessToken, clearAccessToken } from './token.js';
import { withScheme } from '$lib/core/util/url.js';
import { actingHeaderFor } from './acting.js';
import { trackLoading } from '$lib/core/state/loading.js';

export const API_BASE_URL = withScheme(import.meta.env.API_BASE_URL) || 'http://localhost:8080';

export class ApiError extends Error {
	/**
	 * @param {number} status
	 * @param {any} body
	 */
	constructor(status, body) {
		super((body && (body.message || body.error)) || `API 요청 실패 (status ${status})`);
		this.status = status;
		this.body = body;
	}
}

let refreshPromise = null;

/** refreshToken 쿠키로 accessToken을 새로 받아온다. 여러 곳에서 동시에 불러도 요청은 한 번만 나간다.
 * 재발급은 반드시 이 함수로만 한다(/auth/refresh를 따로 부르면 중복 재발급이 된다). */
export function refreshAccessToken() {
	if (!refreshPromise) {
		refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
			method: 'POST',
			credentials: 'include'
		})
			.then(async (res) => {
				if (!res.ok) throw new ApiError(res.status, await safeJson(res));
				const data = await res.json();
				setAccessToken(data.accessToken);
				return data.accessToken;
			})
			.finally(() => {
				refreshPromise = null;
			});
	}
	return refreshPromise;
}

/** 재발급 실패가 로그인 만료(4xx)인지. 네트워크 오류·서버 장애(5xx)·일시 거절(408/429)은 로그인을 유지한다 */
const isSessionExpired = (e) => e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429;

async function safeJson(res) {
	try {
		return await res.json();
	} catch {
		return null;
	}
}

/**
 * 공통 fetch 래퍼. Authorization 헤더를 자동으로 붙이고, 401이면 /auth/refresh로 한 번
 * 재시도한다. 로그인이 만료된 거면 토큰을 지우고 로그인 화면으로 보내고, 재발급이 일시적으로
 * 실패한 거면 로그인은 둔 채 에러만 던진다.
 * @param {string} path  "/stores/1/works" 처럼 API_BASE_URL 뒤에 붙는 경로
 * @param {{method?:string, body?:any, params?:Record<string,any>, isRetry?:boolean}} [opts]
 */
export async function apiFetch(path, opts = {}) {
	const { method = 'GET', body, params, isRetry = false } = opts;

	let url = `${API_BASE_URL}${path}`;
	if (params) {
		const qs = new URLSearchParams();
		for (const [k, v] of Object.entries(params)) {
			if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
		}
		const s = qs.toString();
		if (s) url += (url.includes('?') ? '&' : '?') + s;
	}

	const headers = {};
	const token = getAccessToken();
	if (token) headers['Authorization'] = `Bearer ${token}`;
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	const acting = actingHeaderFor(path);
	if (acting) headers['X-Acting-Ticket-Id'] = acting;

	const res = await fetch(url, {
		method,
		headers,
		credentials: 'include', // /auth/refresh 쿠키 전송용
		body: body !== undefined ? JSON.stringify(body) : undefined
	});

	if (res.status === 401 && !isRetry && path !== '/auth/refresh') {
		const current = getAccessToken();
		// 기다리는 사이 로그아웃·만료 처리가 끝났으면 다시 재발급하지 않는다
		if (token && !current) throw new ApiError(401, { message: '로그인이 만료됐어요' });
		// 다른 요청이 이미 재발급을 끝냈으면(토큰이 바뀌었으면) 새 토큰으로 재시도만 한다
		if (current === token) {
			try {
				await refreshAccessToken();
			} catch (e) {
				if (!isSessionExpired(e)) throw e;
				clearAccessToken();
				if (typeof window !== 'undefined') {
					window.location.href = '/login';
				}
				throw new ApiError(401, { message: '로그인이 만료됐어요' });
			}
		}
		return apiFetch(path, { ...opts, isRetry: true });
	}

	if (res.status === 204) return null;

	const contentType = res.headers.get('content-type') || '';
	const data = contentType.includes('application/json') ? await safeJson(res) : null;

	if (!res.ok) {
		throw new ApiError(res.status, data);
	}
	return data;
}

// 사용자 조작 없이 백그라운드로 도는 쓰기 요청은 화면을 막지 않는다(FCM 토큰 등록 등).
const SILENT_WRITE_PATHS = ['/fcm-tokens'];

/** 쓰기(POST/PATCH/PUT/DELETE)는 끝날 때까지 전역 로딩 오버레이로 화면을 막아 중복 제출을 막는다.
 * GET은 화면마다 자기 로딩 표시가 있어 오버레이를 쓰지 않는다. */
const write = (method, path, body) =>
	SILENT_WRITE_PATHS.includes(path)
		? apiFetch(path, { method, body })
		: trackLoading(() => apiFetch(path, { method, body }));

export const get = (path, params) => apiFetch(path, { method: 'GET', params });
export const post = (path, body) => write('POST', path, body);
export const patch = (path, body) => write('PATCH', path, body);
export const put = (path, body) => write('PUT', path, body);
export const del = (path) => write('DELETE', path);
