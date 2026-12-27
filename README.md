# careely 사용자 프론트

AI 이력서 기반 면접 연습 서비스의 사용자 웹과 Android 앱입니다.

| 경로 | 기술 | 실행 |
| --- | --- | --- |
| `web/` | Next.js, React, TypeScript | `cd web && npm install && npm run dev` |
| `mobile/` | React Native, Expo, TypeScript | `cd mobile && npm install && npm run android` |

웹과 앱은 같은 서버 API와 계정을 사용합니다. 화면 구현은 각 플랫폼에 맞게 진행하며, 공통 타입·API·설정은 실제 기능 개발 시 공유합니다.

설계 원본은 서버 저장소의 `docs/`를 참조합니다.
