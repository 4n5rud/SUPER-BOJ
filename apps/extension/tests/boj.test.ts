// @vitest-environment jsdom
import { expect, test, vi } from 'vitest';
import bojSourceLanguages from '../../../packages/protocol/boj-source-languages.json';
import { payloadSchemas } from '../adapters/protocol';
import { acceptedRows, account, autoSyncLanguage, parseProblem, parseStatus, problemTitle, submissionLanguage } from '../adapters/boj';

test('reads the signed-in account from the BOJ header with a script-driven logout link', () => {
  const url = new URL('https://acmicpc.net/status?user_id=bob');
  document.body.innerHTML = '<header><ul><li><a class="username" href="/user/Alice">Alice</a></li><li><a href="#">로그아웃</a></li></ul></header><a href="/user/bob">bob</a>';
  expect(account(document, url)).toBe('alice');
  document.querySelector('.username')?.setAttribute('href', 'https://www.acmicpc.net/user/Alice');
  expect(account(document, url)).toBeNull();
  document.querySelector('.username')?.remove();
  expect(account(document, url)).toBeNull();
});

test('reads only a matched pair of samples from an official problem page', () => {
  document.body.innerHTML = '<span id="problem_title">Test</span><pre id="sample-input-1">1 2\n</pre><pre id="sample-output-1">3\n</pre>';
  expect(parseProblem(document, 'https://acmicpc.net/problem/1000')).toMatchObject({
    problemId: 1000, title: 'Test', samples: [{ id: '1', input: '1 2\n', expectedOutput: '3\n' }],
  });
  expect(parseProblem(document, 'https://acmicpc.net.example/problem/1000')).toBeNull();
  document.querySelector('#sample-output-1')?.remove();
  expect(() => parseProblem(document, 'https://acmicpc.net/problem/1000')).toThrow();
});

test('matches supported BOJ language labels to the corresponding profiles', () => {
  expect(['Rust 2021', 'Rust', 'C11', 'C++17', 'Python 3', 'Java 11', 'node.js', 'Ruby'].map(submissionLanguage))
    .toEqual(['rust', 'rust', 'c', 'cpp', 'python', 'java', 'javascript', 'ruby']);
  expect(['PyPy3', 'C++20', 'Java 8', 'Kotlin'].map(submissionLanguage))
    .toEqual([undefined, undefined, undefined, undefined]);
  expect(['Go', 'Swift', 'Perl', 'Bash'].map(submissionLanguage)).toEqual(['go', 'swift', 'perl', 'bash']);
  expect(['awk', 'sed', 'Tcl'].map(submissionLanguage)).toEqual(['awk', 'sed', 'tcl']);
});

test('selects accepted submissions for languages without a local runtime profile', () => {
  const row = { submissionId: '1', accountContext: 'alice', problemId: 1330, rawVerdict: 'Accepted',
    language: 'Kotlin (JVM)', submittedAt: null, memoryKb: null, executionTimeMs: null };
  expect(acceptedRows([row], 'alice')).toEqual([row]);
  expect(submissionLanguage(row.language)).toBeUndefined();
});

test('every catalogued BOJ language has an accepted-submission IPC mapping', () => {
  const importSchema = payloadSchemas.IMPORT_ACCEPTED_SUBMISSION;
  for (const name of Object.keys(bojSourceLanguages)) {
    const language = autoSyncLanguage(name);
    expect(language, name).toBeDefined();
    expect(importSchema.shape.language.safeParse(language).success, name).toBe(true);
  }
});

test('selects accepted BOJ variants for source sync with the correct language family', () => {
  const variants = [
    ['Rust 2015', 'rust'], ['Rust 2024', 'rust'],
    ['C90', 'c'], ['C99', 'c'], ['C2x', 'c'],
    ['C90 (Clang)', 'c'], ['C99 (Clang)', 'c'], ['C11 (Clang)', 'c'], ['C2x (Clang)', 'c'],
    ['C++98', 'cpp'], ['C++11', 'cpp'], ['C++14', 'cpp'],
    ['C++20', 'cpp'], ['C++23', 'cpp'], ['C++26', 'cpp'],
    ['C++98 (Clang)', 'cpp'], ['C++11 (Clang)', 'cpp'], ['C++14 (Clang)', 'cpp'],
    ['C++17 (Clang)', 'cpp'], ['C++20 (Clang)', 'cpp'],
    ['Python 2', 'python'], ['PyPy2', 'python'], ['PyPy3', 'python'],
    ['Java 8', 'java'], ['Java 8 (OpenJDK)', 'java'], ['Java 15', 'java'],
  ] as const;
  const rows = [...variants.map(([label]) => label), 'Unknown BOJ language', 'C++27'].map((language, index) => ({
    submissionId: String(index + 1), accountContext: 'alice', problemId: 1330,
    rawVerdict: 'Accepted', language, submittedAt: '2026-11-28T00:00:00.000Z',
    memoryKb: null, executionTimeMs: null,
  }));
  const selected = acceptedRows(rows, 'alice', Date.parse('2026-11-27T08:00:00.000Z'));
  expect(selected.map(({ language }) => [language, autoSyncLanguage(language)])).toEqual(variants);
});

test('reads reordered status columns and a language with a source action label', () => {
  document.body.innerHTML = `<table id="status-table">
    <thead><tr><th>Submission #</th><th>Problem</th><th>Level</th><th>User</th><th>Language</th>
      <th>Result</th><th>Memory (KB)</th><th>Time (ms)</th><th>Submitted</th></tr></thead>
    <tbody><tr><td>123</td><td><a href="/problem/1330">1330</a></td><td>Bronze</td>
      <td><a href="/user/Alice">Alice</a></td><td><a href="/source/123">Rust 2018</a> / 수정</td>
      <td><span>맞았습니다!!</span></td><td>1024</td><td>12</td><td><a data-timestamp="1700000000">just now</a></td>
    </tr></tbody></table>`;
  const rows = parseStatus(document, 'https://www.acmicpc.net/status?user_id=alice');
  expect(rows).toEqual([{
    submissionId: '123', accountContext: 'alice', problemId: 1330, rawVerdict: '맞았습니다!!',
    memoryKb: 1024, executionTimeMs: 12, language: 'Rust 2018', submittedAt: '2023-11-14T22:13:20.000Z',
  }]);
  expect(acceptedRows(rows ?? [], 'alice', 1699999999000).map((row) => row.submissionId)).toEqual(['123']);
  expect(submissionLanguage('Rust 2018')).toBe('rust');
  expect(parseStatus(document, 'https://www.acmicpc.net/status?contest_id=1')).toBeNull();
});

test('selects only the signed-in user\'s accepted rows in supported languages', () => {
  const row = { submissionId: '1', accountContext: 'alice', problemId: 1330, rawVerdict: '맞았습니다!!',
    language: 'Python 3', submittedAt: null, memoryKb: null, executionTimeMs: null };
  const rows = [row, { ...row, submissionId: '2', accountContext: 'bob' }, { ...row, submissionId: '3', rawVerdict: '틀렸습니다' },
    { ...row, submissionId: '4', language: 'Unknown BOJ language' }, { ...row, submissionId: '5', language: 'Rust 2021' }];
  expect(acceptedRows(rows, 'alice').map((item) => item.submissionId)).toEqual(['1', '5']);
  const stamped = (id: string, submittedAt: string | null, rawVerdict = '맞았습니다!!') => ({ ...row, submissionId: id, submittedAt, rawVerdict });
  const since = Date.parse('2026-11-27T08:00:00.000Z');
  expect(acceptedRows([
    stamped('10', '2026-11-27T07:59:59.999Z'), stamped('11', '2026-11-27T08:00:00.000Z'), stamped('12', '2026-11-28T00:00:00.000Z'),
    stamped('13', null), stamped('14', '2026-11-28T00:00:00.000Z', 'Accepted'), stamped('15', '2026-11-28T00:00:00.000Z', '틀렸습니다'),
  ], 'alice', since).map((item) => item.submissionId)).toEqual(['11', '12', '14']);
  expect(problemTitle('<span id="problem_title"> 두 수 비교하기 </span>')).toBe('두 수 비교하기');
  expect(problemTitle('<p>login</p>')).toBeNull();
});

test('accepts only GitHub repository names that can be created', async () => {
  Object.assign(globalThis, { __SUPER_BOJ_GITHUB_CLIENT_ID__: 'test' });
  const { validRepositoryName } = await import('../adapters/github');
  expect(['boj-solutions', 'BOJ_2026', 'a.b'].every(validRepositoryName)).toBe(true);
  expect(['', '.', '..', 'name.git', 'has space', 'ㄱ', 'x'.repeat(101)].some(validRepositoryName)).toBe(false);
});

test('OAuth device flow requests the repository scope without a client secret', async () => {
  Object.assign(globalThis, { __SUPER_BOJ_GITHUB_CLIENT_ID__: 'test' });
  const { authorizeGithub } = await import('../adapters/github');
  const fetchMock = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ device_code: 'device-test', user_code: 'ABCD-EFGH', expires_in: 90, interval: 1 }))
    .mockResolvedValueOnce(Response.json({ error: 'access_denied' }));
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
  try {
    const code = vi.fn();
    const login = authorizeGithub(code, new AbortController().signal);
    const verified = expect(login).rejects.toThrow('GitHub 승인이 취소됐거나 시간이 만료됐습니다.');
    await vi.advanceTimersByTimeAsync(1000);
    await verified;
    expect(code).toHaveBeenCalledWith('ABCD-EFGH');
    expect(String(fetchMock.mock.calls[0][1]?.body)).toBe('client_id=test&scope=repo');
    expect(String(fetchMock.mock.calls[1][1]?.body)).toBe('client_id=test&device_code=device-test&grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Adevice_code');
  } finally {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

test('builds a permission error the user can send as it is', async () => {
  Object.assign(globalThis, { __SUPER_BOJ_GITHUB_CLIENT_ID__: 'test' });
  const { permissionDeniedMessage } = await import('../adapters/github');
  expect(permissionDeniedMessage(403, 'Resource not accessible by integration', 'administration=write'))
    .toBe('GitHub 계정에 저장소 생성 권한이 없습니다. (403: Resource not accessible by integration, 필요 권한: administration=write)');
  expect(permissionDeniedMessage(404, null, null)).toBe('GitHub 계정에 저장소 생성 권한이 없습니다. (404)');
  expect(permissionDeniedMessage(403, 'a\n b', ' ')).toBe('GitHub 계정에 저장소 생성 권한이 없습니다. (403: a b)');
});
