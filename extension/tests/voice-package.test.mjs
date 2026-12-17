import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'

test('40M preflight rejects incorrect weights without changing the installed build', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'phonetik-assets-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  mkdirSync(join(cwd, 'dist/model'), { recursive: true })
  const installed = join(cwd, 'dist/model/model.q8.gguf')
  writeFileSync(installed, 'existing')
  writeFileSync(join(cwd, 'model.q8.gguf'), 'wrong model')
  const result = spawnSync(process.execPath, [resolve('scripts/package-voice.mjs'), '--prepare'], {
    cwd, encoding: 'utf8',
    env: { PHONETIK_MODEL: '40m', PHONETIK_MODEL_DIR: cwd },
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Invalid Phonon asset/)
  assert.equal(readFileSync(installed, 'utf8'), 'existing')
})
