# ADR 0009 · GitHub OAuth와 Git Database API 동기화

## 결정

GitHub 로그인을 GitHub App에서 OAuth App Device Flow로 전환합니다. 확장에 공개 Client ID를 포함하고 비공개 및 공개 저장소를 지원하기 위해 `repo` 범위를 요청합니다. 기존 GitHub App 세션과 OAuth 세션의 저장 키를 구분하며, 접근 토큰은 브라우저 세션과 Native Core 메모리에만 둡니다. 저장소 주소와 로컬 Git 자격 증명으로 연결하는 방식도 제공됩니다.

OAuth로 시작한 제출 작업은 선택한 원격의 최신 브랜치를 관리 clone에 가져온 뒤 GitHub Git Database API로 커밋을 만듭니다. SQLite에 커밋 ID와 부모를 기록한 뒤 `force: false`로 지정 브랜치를 갱신합니다. 응답이 유실되면 저장된 커밋이 원격 브랜치에 있는지 확인합니다. 원격이 먼저 전진하면 제출 경로를 다시 검증해 최신 상태 위에 커밋을 만듭니다. 전용 clone과 제출별 파일 경로, 자동 동기화 동의는 기존 계약을 따릅니다.

로컬 Git 인증 경로에서는 원격의 동시 변경을 관리 clone에서 병합할 수 있습니다. 파일 충돌, 이전 원격 이력의 재작성, 제출 파일 변경을 확인하면 작업을 중단합니다. 양쪽 경로 모두 강제 푸시를 하지 않습니다.

[GitHub OAuth Device Flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#device-flow) · [GitHub Git Database API](https://docs.github.com/en/rest/guides/using-the-rest-api-to-interact-with-your-git-database)
