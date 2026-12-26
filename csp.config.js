import { loadEnv } from 'vite';
import { withScheme } from './src/lib/core/util/url.js';

// 화면에 끼어든 스크립트가 실행되거나 데이터를 밖으로 보내지 못하게 막는 CSP. 빌드된 index.html에 <meta>로
// 들어가고, 시작용 인라인 스크립트의 해시는 SvelteKit이 붙인다. <meta>에서는 Report-Only와 frame-ancestors가
// 동작하지 않아 iframe 차단은 vercel.json 헤더로 한다.
//
// 새 외부 주소를 쓰는 기능을 추가하면 여기에도 넣어야 한다. 빠지면 CSP를 켠 배포에서만 막힌다.

/** @returns {import('@sveltejs/kit').KitConfig['csp']} CSP_ENABLED=true가 아니면 undefined(CSP 없음) */
export function cspFromEnv() {
	const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), '');
	if (env.CSP_ENABLED !== 'true') return undefined;

	/** 필수 주소가 빠진 채 켜면 배포 뒤에 기능이 막히므로 빌드에서 멈춘다 */
	const origin = (name) => {
		if (!env[name]) throw new Error(`CSP_ENABLED=true면 ${name}도 설정해야 해요`);
		return new URL(withScheme(env[name])).origin;
	};
	const api = origin('API_BASE_URL');
	const cdn = origin('CDN_BASE_URL');
	const s3 = origin('S3_BASE_URL');

	return {
		mode: 'hash',
		directives: {
			'default-src': ['self'],
			'script-src': ['self'],
			// 인라인 style 속성을 많이 써서 unsafe-inline이 필요하다(스크립트 차단과는 무관)
			'style-src': ['self', 'unsafe-inline', 'https://fonts.googleapis.com'],
			'font-src': ['self', 'https://fonts.gstatic.com'],
			// blob: = 업로드 미리보기와 PROTECTED 이미지, S3 = 서류 보기(download-presign)
			'img-src': ['self', 'blob:', 'data:', s3],
			// S3 = presign 업로드(PUT), googleapis = FCM 웹 푸시 토큰 발급
			'connect-src': ['self', api, cdn, s3, 'https://firebaseinstallations.googleapis.com', 'https://fcmregistrations.googleapis.com'],
			'worker-src': ['self'],
			'object-src': ['none'],
			'base-uri': ['self'],
			'form-action': ['self']
		}
	};
}
