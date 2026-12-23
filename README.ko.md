<div align="center">
  <img src="docs/images/logo.svg" width="76" alt="">
  <h1>SourceLoop</h1>
  <p><strong>NotebookLM 답변에서 인용 번호를 누르면 근거가 된 원문이 열립니다.</strong></p>
  <p>
    <a href="https://github.com/lteawoo/SourceLoop/releases/latest"><img alt="Latest GitHub release" src="https://img.shields.io/github/v/release/lteawoo/SourceLoop?style=flat-square"></a>
    <a href="https://www.npmjs.com/package/sourceloop"><img alt="Version on npm" src="https://img.shields.io/npm/v/sourceloop?style=flat-square"></a>
    <img alt="Node.js 24+" src="https://img.shields.io/badge/Node.js-24%2B-30734a?style=flat-square">
    <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-6451bd?style=flat-square"></a>
  </p>
  <p><a href="#설치">설치</a> · <a href="#빠른-시작">빠른 시작</a> · <a href="examples/sample-vault">샘플 Vault</a> · <a href="docs/cli-reference.md">CLI</a> · <a href="README.md">English</a></p>
</div>

Codex, Claude Code, Gemini CLI에서 연구할 주제와 자료를 알려주세요. 에이전트가 질문을 설계하면 SourceLoop가 전용 Chrome에서 NotebookLM에 질문하고, 답변과 인용, 소스 노트를 로컬에 Markdown과 JSON으로 저장합니다.

![Obsidian에서 인용 1번을 누르면 소스 노트의 근거 문단이 강조되고 영상 7분 13초 링크가 나타납니다](docs/images/demo.gif)

**로그인 없이 체험하기** — [저장소 ZIP](https://github.com/lteawoo/SourceLoop/archive/refs/heads/main.zip)을 풀고 Obsidian에서 [examples/sample-vault](examples/sample-vault) 폴더를 보관함으로 여세요. **Start here** 노트부터 읽으면 됩니다. 데모에는 팀 어번의 강연을 짧게 요약한 문장과 직접 확인한 재생 시점을 담았습니다. [답변](docs/images/answer.png) · [소스](docs/images/source.png) · [그래프](docs/images/graph.png)

## 설치

**Node.js 24 이상**과 npm이 필요합니다. 실제 질의응답에는 Google Chrome과 Notebook에 접근할 수 있는 Google 계정이 필요합니다. Markdown은 Obsidian 없이도 읽을 수 있습니다.

```bash
npm install -g https://github.com/lteawoo/SourceLoop/releases/download/v0.2.0/sourceloop-0.2.0.tgz
sourceloop --version
```

버전이 `0.2.0`으로 표시되는지 확인하세요. npm의 `latest`가 이전 버전을 가리키더라도 같은 예제를 실행할 수 있도록 [GitHub 릴리즈](https://github.com/lteawoo/SourceLoop/releases/tag/v0.2.0)를 직접 설치합니다.

## 빠른 시작

아래 예제는 Codex용입니다. Claude Code는 `claude`, Gemini CLI는 `gemini`로 바꿔서 한 번만 초기화하세요. 에이전트 없이 진행하려면 [CLI 시작 가이드](docs/quick-start.md)를 참고하세요.

```bash
mkdir my-research
cd my-research
sourceloop init --ai codex
sourceloop chrome launch --name research
```

새 Chrome 창에서 Google에 로그인하고 Notebook을 연 다음 연결 상태를 확인합니다.

```bash
sourceloop attach validate attach-research
```

`my-research` 폴더에서 에이전트를 실행하고 다음과 같이 요청하세요.

> SourceLoop로 마감 기한이 행동에 미치는 영향을 조사해 줘. 새 노트북에 https://www.youtube.com/watch?v=arj7oStGLkU 영상을 등록하고 질문하기 전에 `--timestamps`로 동기화해 줘. 패닉 몬스터와 인생 달력에 대해 한 질문씩 하고, 요약 노트를 저장한 다음 어떤 인용을 확인할 수 있는지 알려 줘.

Obsidian에서 `vault/`를 보관함으로 엽니다. `runs/<run-id>/outputs/`에서 요약을, 같은 실행 폴더의 `exchanges/`에서 개별 답변을 확인하세요. 중단됐다면 같은 ID로 `sourceloop run <run-id>`를 실행하면 저장된 질문을 건너뛰고 이어서 진행합니다.

## 인용 확인하기

답변, 요약, 개요에서 연결된 **[1]**을 누르면 `vault/sources/` 안의 근거 문단으로 이동합니다. 데모에서 패닉 몬스터를 설명하는 문단 위의 링크를 누르면 [강연 7분 13초](https://www.youtube.com/watch?v=arj7oStGLkU&t=433s)부터 재생됩니다. 저장된 원문은 오프라인에서도 읽을 수 있습니다.

| 자료 | 등록 방법 | 인용으로 확인할 수 있는 내용 |
| --- | --- | --- |
| YouTube | 영상 URL 등록 | 원문과 자막이 한 곳에서만 일치할 때 해당 재생 링크 |
| PDF, 텍스트 파일, 스크립트 | 로컬에 수집하고 소스 ID로 등록 | Notebook이 읽은 텍스트의 해당 문단 |
| 웹 페이지 | URL 등록 | 저장된 원문과 확인 가능한 원본 URL |
| 기존 노트북 | 노트북 연결, 소스 목록 선언 후 동기화 | 화면에서 읽은 자료 중 인용과 일치하는 문단 |

SourceLoop는 같은 노트북의 자료에서 제목과 인용문을 함께 대조합니다. 출처를 하나로 특정할 수 없으면 답변 노트에 인용을 남겨 직접 확인할 수 있습니다. [인용 연결 방식](docs/citation-system.md)

## 개인정보와 저장 위치

- 질문과 등록한 자료는 Chrome을 통해 Notebook에 전달됩니다. 공유할 권한이 있는 자료만 등록하세요.
- `.sourceloop/`에는 전용 브라우저 프로필과 소스 캐시가 있습니다. 외부에 공개하지 마세요. `vault/`에도 원문 전체와 로컬 경로가 들어갈 수 있으므로 공유 전에 확인하세요.
- `--timestamps`를 사용하면 연결된 브라우저에서 YouTube 페이지를 열기 때문에 시청 기록에 영향을 줄 수 있습니다. 기본 동기화는 YouTube 페이지를 열지 않습니다.

## 문서

[CLI 명령어](docs/cli-reference.md) · [기존 노트북 연결](docs/quick-start.md#use-an-existing-notebook) · [자주 묻는 질문과 문제 해결](docs/troubleshooting.md) · [에이전트 가이드](docs/llm-playbook.md) · [아키텍처](docs/architecture.md) · [변경 이력](CHANGELOG.md)

## 개발

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
node dist/index.js --help
```

[기여 가이드](CONTRIBUTING.md)와 [테스트 계획](docs/test-plan.md)을 참고하세요. SourceLoop는 [MIT 라이선스](LICENSE)로 배포됩니다.
