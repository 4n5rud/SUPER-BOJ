<h1 align="center"><img src="docs/images/super-boj-logo.png" width="560" alt="SUPER_BOJ"></h1>

백준 문제 옆에서 코드를 작성하고 로컬에서 테스트하는 브라우저 확장입니다. 확인한 제출의 소스와 채점 결과를 보관하고, 연결한 GitHub 저장소에 동기화할 수 있습니다. 현재 Pre-alpha 버전입니다.

- <a href="#소스에서-설치하기"><img src="docs/images/icons/terminal.svg" width="14" height="14" alt=""> 소스에서 설치</a>
- <a href="#사용-방법"><img src="docs/images/icons/list.svg" width="14" height="14" alt=""> 사용 방법</a>
- <a href="#github-자동-동기화"><img src="docs/images/icons/branch.svg" width="14" height="14" alt=""> GitHub 자동 동기화</a>
- <a href="#설치-확인"><img src="docs/images/icons/check.svg" width="14" height="14" alt=""> 설치 확인</a>

## 소스에서 설치하기

Chrome 116 이상, Node.js 24 이상, `package.json`에 지정된 pnpm이 필요합니다.

```sh
pnpm install --frozen-lockfile
pnpm build
```

1. Chrome에서 `chrome://extensions`를 열고 **개발자 모드**를 켭니다.
2. **압축해제된 확장 프로그램을 로드합니다**를 선택하고 `apps/extension/.output/chrome-mv3`를 지정합니다. macOS에서 `.output`이 보이지 않으면 **⌘ + ⇧ + .**을 누릅니다.
3. 로컬 테스트, 제출 연결, GitHub 동기화를 사용하려면 로컬 연결 도구를 설치합니다. 소스 빌드에는 Rust stable이 필요합니다. 설치 후 패널의 **설정**에서 **로컬 실행** 항목의 **연결 테스트**를 누릅니다. [운영체제별 설치](docs/INSTALLATION.md)

Firefox 128 이상에서는 `pnpm build:firefox`로 빌드한 후 임시 확장과 Core를 등록합니다. [Firefox 설치](docs/INSTALLATION.md#firefox에서-설치하기)

## 사용 방법

1. **초안 작성.** 백준 문제 페이지에서 SUPER_BOJ 아이콘을 누릅니다. **에디터**에서 언어를 선택하고 코드를 입력하면 초안이 자동으로 저장됩니다.
2. **로컬 테스트.** 에디터의 **전체 실행**을 누르면 오른쪽 패널에 케이스별 결과가 표시됩니다. **테스트 케이스** 탭에서 예제와 사용자 입력을 개별 실행할 수 있습니다. 선택한 언어의 컴파일러나 인터프리터가 필요합니다. 실행 코드는 사용자 계정 권한으로 동작하므로 직접 작성하고 신뢰하는 코드만 실행합니다. 지원 범위와 실행 권한은 [언어 프로필](docs/decisions/0007-language-profiles.md)과 [보안 문서](docs/SECURITY.md)를 참고합니다.
3. **제출과 이력 연결.** 문제 페이지에서 에디터의 **공식 제출** 아이콘을 누르면 코드를 복사하고 공식 제출 페이지를 엽니다. 같은 언어를 선택하고 코드를 붙여넣어 직접 제출합니다. 제출 전에 로컬 연결을 설정하면 준비 기록도 저장됩니다. 백준 채점 현황을 연 뒤 에디터의 **제출 기록 연결**에서 내 제출 행과 준비 기록을 선택하고, 공식 제출 코드를 붙여넣어 확인합니다. C11, C++17, Python 3, Java 11, Rust 2021, node.js, Ruby, Go, Swift, Perl, Bash, awk, sed, Tcl의 기록을 연결할 수 있습니다. [백준 제출 연동](docs/BOJ_INTEGRATION.md)

## GitHub 자동 동기화

1. 사이드패널의 **GitHub** 탭에서 **GitHub로 연결**을 누릅니다. GitHub에 표시된 승인 화면에서 확장이 안내한 코드를 입력합니다. OAuth로 연결하므로 GitHub App을 설치할 필요가 없습니다.
2. 기존 저장소를 선택하거나 새 저장소를 만듭니다. 로컬 Git 인증을 사용하는 경우 **저장소 주소로 연결**에서 저장소와 브랜치를 지정할 수 있습니다.
3. 자동 동기화에 동의한 뒤 백준에 직접 제출합니다. 채점 현황에서 본인의 정답 제출을 감지하면 소스와 채점 결과가 제출별로 저장됩니다. 공개 저장소에 동기화한 소스와 메타데이터는 공개됩니다. [연결 및 복구 방법](docs/GIT_SYNC.md)

## 설치 확인

아래 로컬 검증용 코드를 패널에 붙여넣고 **사용자 테스트 실행**을 누릅니다. 입력에 `1 2`, 예상 출력에 `3`을 넣으면 실제 출력에 `3`과 함께 `PASSED`가 표시되어야 합니다. 백준 제출이나 GitHub 연결 없이 이 검증을 수행할 수 있습니다.

```rust
use std::io::{self, Read};

fn main() {
    let mut input = String::new();
    io::stdin().read_to_string(&mut input).unwrap();
    let mut numbers = input.split_whitespace().map(|n| n.parse::<i32>().unwrap());
    println!("{}", numbers.next().unwrap() + numbers.next().unwrap());
}
```

터미널에서는 같은 코드를 `main.rs`로 저장해 다음처럼 확인할 수 있습니다.

```sh
cargo run --locked -- doctor
printf '1 2\n' | cargo run --locked -- run main.rs
```

## 개발

### 테스트와 빌드

```sh
cargo fmt --all -- --check
cargo clippy --locked --workspace --all-targets -- -D warnings
cargo test --locked --workspace
cargo build --locked
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

### 문서

- [아키텍처](docs/ARCHITECTURE.md)
- [빌드와 테스트](docs/DEVELOPMENT.md)
- [기술 검증 기록](docs/FEASIBILITY.md)
- [IPC 프로토콜](docs/IPC_PROTOCOL.md)
- [기여 안내](CONTRIBUTING.md)
- [MIT 라이선스](LICENSE)

### 검증 범위

Apple Silicon macOS에서 Chrome 확장과 로컬 Core의 통신, 로컬 코드 실행, 실제 백준 정답 가져오기, 기존 Git 인증 경로의 푸시를 확인했습니다. OAuth Device Flow 코드 발급은 GitHub에서 확인했고, GitHub API의 동시 갱신과 재시작 복구는 자동화 테스트로 확인했습니다. 실제 저장소를 대상으로 한 OAuth 푸시와 Windows·Linux 실사용은 검증이 남아 있습니다.

<p align="center"><img src="docs/images/super-boj-mascot.png" width="144" alt="파란 망토를 두르고 앞발을 든 SUPER_BOJ 고양이 마스코트"></p>

바로가기에 [theSVG 아웃라인 아이콘](https://thesvg.org/ui)을, 확장 GitHub 화면에 [theSVG GitHub 로고](https://thesvg.org/icon/github)를 사용합니다. [MIT 라이선스](docs/images/icons/LICENSE)
