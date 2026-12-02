# ADR 0010 · Firefox 사이드바와 Native Messaging

Chrome과 Firefox는 같은 사이드패널 페이지와 Native Core를 사용합니다. WXT가 Chrome용 `side_panel`과 Firefox용 `sidebar_action`을 생성합니다. Firefox 최소 버전은 128이며 확장 ID는 `super-boj@4n5rud.github.io`입니다.

Firefox 수동 설치는 Mozilla 등록 경로에 별도의 매니페스트를 만들고 `allowed_extensions`에 고정 ID를 지정합니다. Chrome 등록은 `allowed_origins`를 사용합니다. 임시 확장은 같은 ID로 개발 중 연결할 수 있으며, Core 데이터와 관리 clone은 기존 사용자 경로를 공유합니다.

기존 릴리스 패키지는 Chrome 등록용입니다. Firefox의 설치 안내는 수동 등록 문서로 연결합니다.
