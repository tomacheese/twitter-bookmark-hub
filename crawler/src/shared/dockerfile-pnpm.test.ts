import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import test from 'node:test'

/** cwd 配下のどこから実行しても動くよう、pnpm-workspace.yaml のある祖先をリポジトリルートとする */
function findRepoRoot(): string {
  let dir = process.cwd()
  while (!existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
    const parent = path.dirname(dir)
    if (parent === dir) {
      throw new Error('pnpm-workspace.yaml not found in any ancestor of cwd')
    }
    dir = parent
  }
  return dir
}

const repoRoot = findRepoRoot()

const dockerfiles = [
  'analyzer/Dockerfile',
  'crawler/Dockerfile',
  'viewer/Dockerfile',
]

const packageJson = JSON.parse(
  readFileSync(path.join(repoRoot, 'package.json'), 'utf8')
) as { packageManager: string }
const expected = /^pnpm@(\d+\.\d+\.\d+)$/.exec(packageJson.packageManager)

void test('packageManager が pnpm@x.y.z 形式である', () => {
  assert.notEqual(expected, null)
})

for (const dockerfile of dockerfiles) {
  void test(`${dockerfile} の pnpm イメージタグが packageManager と一致する`, () => {
    const content = readFileSync(path.join(repoRoot, dockerfile), 'utf8')
    const match =
      /^FROM ghcr\.io\/pnpm\/pnpm:(\d+\.\d+\.\d+)-alpine AS pnpm$/m.exec(
        content
      )
    assert.notEqual(match, null)
    assert.equal(match?.[1], expected?.[1])
  })
}
