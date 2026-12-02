# ADR 0007 · 실행 언어 프로필과 환경 변수 허용 목록

## 맥락

Rust 외의 백준 제출 언어를 로컬에서 실행하면서, 임의 명령을 실행하지 않아야 합니다.

## 결정

언어별 도구 이름, 소스 파일 이름, 인자를 Core에 고정합니다. 도구는 왼쪽부터 찾습니다.

| 언어 | 도구 | 파일 | 컴파일 | 실행 |
| --- | --- | --- | --- | --- |
| `rust` | `rustc` | `main.rs` | `--edition=2021 -O` | 생성한 실행 파일 |
| `c` | `gcc-11`, `gcc`, `clang` | `Main.c` | `-O2 -Wall -std=gnu11 -DONLINE_JUDGE -DBOJ -lm` | 생성한 실행 파일 |
| `cpp` | `g++-11`, `g++`, `clang++` | `Main.cc` | `-O2 -Wall -std=gnu++17 -DONLINE_JUDGE -DBOJ -lm` | 생성한 실행 파일 |
| `python` | `python3.13`, `python3` | `Main.py` | `-W ignore -m py_compile` | `-W ignore Main.py` |
| `java` | `JAVA_HOME` 또는 PATH의 `javac`와 같은 폴더의 `java` | `Main.java` | `--release 11 -encoding UTF-8` | `-Dfile.encoding=UTF-8 -XX:+UseSerialGC -DONLINE_JUDGE=1 -DBOJ=1 -cp . Main` |
| `javascript` | `node` | `Main.js` | `node --check Main.js` | `node Main.js` |
| `ruby` | `ruby` | `Main.rb` | `ruby -c Main.rb` | `ruby Main.rb` |
| `go` | `go` | `Main.go` | `go build -o <실행 파일> Main.go` | 생성한 실행 파일 |
| `swift` | `swiftc` | `Main.swift` | `swiftc -O -module-cache-path .module-cache Main.swift -o <실행 파일>` | 생성한 실행 파일 |
| `perl` | `perl` | `Main.pl` | `perl -c Main.pl` | `perl Main.pl` |
| `bash` | `bash` | `Main.sh` | `bash -n Main.sh` | `bash Main.sh` |
| `awk` | `gawk`, `awk` | `Main.awk` | — | `awk -f Main.awk` |
| `sed` | `gsed`, `sed` | `Main.sed` | — | `sed -f Main.sed` |
| `tcl` | `tclsh` | `Main.tcl` | — | `tclsh Main.tcl` |

자식 프로세스에는 `PATH`, `HOME`, `USERPROFILE`, `SystemRoot`, `TMPDIR`, `TEMP`, `TMP`, `RUSTUP_HOME`, `CARGO_HOME`, `SDKROOT`, `SystemDrive`, `ProgramData`, `ProgramFiles`, `ProgramFiles(x86)`, `ProgramW6432`만 전달하고, 실행 단계에는 `NO_COLOR=1`을 더합니다. Windows 폴더 변수가 없으면 `rustc`가 MSVC 링커를 찾지 못해 PATH의 다른 `link.exe`를 실행했습니다.

Windows의 Go 컴파일에는 빌드 캐시를 찾을 수 있도록 `LOCALAPPDATA`를 추가로 전달합니다. 이 값이 없으면 실행별 임시 디렉터리에 `GOCACHE`를 둡니다. Swift 버전 확인에는 초기 도구 실행 시간을 고려해 최대 15초를 허용합니다.

## 결과

로컬 도구의 버전은 백준 채점 환경과 다를 수 있습니다. 예를 들어 macOS의 `gcc`는 Clang입니다. JavaScript는 임시 실행 디렉터리에 CommonJS 설정을 두고 로컬 Node.js의 기본 스택 크기를 사용합니다. Go는 단일 소스 파일을 빌드하며 모듈 다운로드, 자동 도구 체인 다운로드, cgo를 끕니다. 시간 제한은 모든 언어에 같은 값을 적용합니다. 제출 준비와 이력 연결은 표에 정의된 14개 언어 프로필을 지원합니다. 기존 v1 요청에서 언어를 생략하면 Rust로 처리합니다. SQLite의 기존 언어 열을 사용하며 기존 Rust 기록을 보존합니다. Git은 프로필별 파일명을 사용하고 기존 Rust 경로 `main.rs`를 유지합니다. [ADR 0001](0001-local-native-execution.md)의 로컬 컴파일 설명은 Rust 프로필에 해당합니다.
