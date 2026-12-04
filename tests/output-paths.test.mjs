import assert from 'node:assert/strict'
import test from 'node:test'
import { validateOutputPaths } from '../scripts/output-paths.mjs'

test('permits the root, bilingual directory, and browser assets', () => {
  validateOutputPaths(['index.html', '404.html', '.nojekyll', 'zh/index.html', 'assets/entry-ABCD1234.js'])
})
for (const path of ['../index.html', 'a/../../index.html', '/index.html', 'assets\\a.js',
  'assets/%2e%2e/hidden.js', 'assets/file.js:stream', 'assets/CON.js', 'zh./index.html']) {
  test('rejects unsafe path ' + path, () => assert.throws(() => validateOutputPaths([path]), /Unsafe output path/))
}
for (const prefix of ['VEXTJS', 'monSQLize', 'schema-dsl', 'devcodex', 'flex-rate-limit', 'permission-core',
  'commflow', 'lorebit', 'capability-graph', 'intent-runtime', 'FlowKit']) {
  test('protects the project prefix ' + prefix, () => {
    assert.throws(() => validateOutputPaths([prefix + '/index.html']), /Protected project path/)
    assert.throws(() => validateOutputPaths([prefix]), /Protected project path/)
  })
}
test('protects newly discovered project names with the same rules', () => {
  assert.throws(() => validateOutputPaths(['future-project/assets/main.js'], ['Future-Project']), /Protected project path/)
})
for (const files of [['zh/index.html', 'ZH/about/index.html'], ['404.html', '404.HTML'],
  ['assets', 'assets/file.js'], ['assets/file.js', 'assets'], ['index.html', 'index.html']]) {
  test('rejects the collision ' + files.join(' / '), () => {
    assert.throws(() => validateOutputPaths(files), /Output path collision/)
  })
}
