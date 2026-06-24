#!/usr/bin/env node
/**
 * lint-changed-lines — diff-aware ESLint gate.
 *
 * Lints only the lines ADDED/CHANGED in this PR (not whole files), so touching
 * a file that still carries pre-existing lint debt does NOT fail the build —
 * only NEW violations on the lines you added do. This "stops regression" while
 * the legacy backlog is burned down incrementally (governance epic backend#2355).
 *
 * Canonical source: eslint-config-bizconnekt (vendored per-repo as
 * scripts/lint-changed-lines.mjs). No runtime dependency beyond git + the
 * repo's own eslint.
 *
 * Env:
 *   BASE_REF        base branch name for PRs (e.g. "new/sub-dev"). Diffs against
 *                   the merge-base of origin/$BASE_REF and HEAD. Falls back to
 *                   HEAD~1 (push events) when unset/unresolvable.
 *   LINT_EXTS       comma list of extensions to lint (default "ts,tsx,js,jsx").
 *   LINT_DIRS       optional space/comma list of top-level dir roots to scope to
 *                   (e.g. "app components core store"). Empty = whole repo.
 *   ESLINT_EXTRA    extra args appended to eslint (e.g. --rule '{"x":"off"}').
 *   ESLINT_BIN      eslint launcher (default "npx eslint").
 *   LINT_FAIL_ON    "error" (default) fails only on new-line ERRORS; "warning"
 *                   also fails on new-line warnings. Default is "error" because
 *                   the no-unsafe / any backlog is warning-level and is being
 *                   burned down incrementally — new lines touching legacy `any`
 *                   context shouldn't be forced to clean it up (no blanket).
 *
 * Exit 0 = no new violations; exit 1 = new violations (or eslint failure).
 */
import { execFileSync, execSync } from 'node:child_process'

const exts = (process.env.LINT_EXTS || 'ts,tsx,js,jsx').split(',').map((e) => e.trim()).filter(Boolean)
const dirs = (process.env.LINT_DIRS || '').split(/[\s,]+/).map((d) => d.trim().replace(/\/$/, '')).filter(Boolean)

function sh(cmd) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

function inScope(file) {
  if (!exts.some((e) => file.endsWith(`.${e}`))) return false
  if (dirs.length && !dirs.some((d) => file === d || file.startsWith(`${d}/`))) return false
  return true
}

// ── Resolve the diff base ────────────────────────────────────────────────────
let base = 'HEAD~1'
const baseRef = process.env.BASE_REF
if (baseRef) {
  try {
    sh(`git fetch --no-tags --depth=0 origin ${baseRef}`)
  } catch {
    /* shallow fetch best-effort; full history usually already present */
  }
  try {
    base = sh(`git merge-base origin/${baseRef} HEAD`)
  } catch {
    try {
      base = sh(`git merge-base ${baseRef} HEAD`)
    } catch {
      base = 'HEAD~1'
    }
  }
}

// ── Changed files in scope (extension + optional dir roots) ──────────────────
const changed = sh(`git diff --name-only --diff-filter=d ${base} HEAD`)
  .split('\n')
  .map((f) => f.trim())
  .filter(Boolean)
  .filter(inScope)

if (changed.length === 0) {
  console.log('lint-changed-lines: no changed source files in scope — nothing to lint.')
  process.exit(0)
}

// ── Added line ranges per file (the "+" side of each hunk) ────────────────────
/** @type {Map<string, Array<[number, number]>>} */
const added = new Map()
const diff = execFileSync('git', ['diff', '-U0', '--diff-filter=d', base, 'HEAD', '--', ...changed], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
})
let current = null
for (const line of diff.split('\n')) {
  if (line.startsWith('+++ b/')) {
    current = line.slice('+++ b/'.length)
    added.set(current, [])
  } else if (line.startsWith('@@') && current) {
    // @@ -a,b +c,d @@   → added lines are [c, c+d-1]; d omitted ⇒ 1; d==0 ⇒ pure deletion
    const m = line.match(/\+(\d+)(?:,(\d+))?/)
    if (m) {
      const start = parseInt(m[1], 10)
      const count = m[2] === undefined ? 1 : parseInt(m[2], 10)
      if (count > 0) added.get(current).push([start, start + count - 1])
    }
  }
}

const isAdded = (file, ln) => {
  const ranges = added.get(file)
  if (!ranges) return false
  return ranges.some(([s, e]) => ln >= s && ln <= e)
}

// ── Run eslint (JSON) over the changed files ─────────────────────────────────
const eslintBin = (process.env.ESLINT_BIN || 'npx eslint').split(' ')
const extra = process.env.ESLINT_EXTRA ? process.env.ESLINT_EXTRA.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) : []
const args = [...eslintBin.slice(1), '--format', 'json', ...extra, ...changed]

let raw
try {
  raw = execFileSync(eslintBin[0], args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
} catch (err) {
  // eslint exits non-zero when it reports problems — stdout still holds the JSON.
  raw = err.stdout || ''
  if (!raw) {
    console.error('lint-changed-lines: eslint failed to run.\n' + (err.stderr || err.message))
    process.exit(1)
  }
}

let results
try {
  results = JSON.parse(raw)
} catch {
  console.error('lint-changed-lines: could not parse eslint JSON output.\n' + raw.slice(0, 2000))
  process.exit(1)
}

// ── Keep only messages on added lines ────────────────────────────────────────
const failOnWarning = (process.env.LINT_FAIL_ON || 'error') === 'warning'
let failures = 0
let advisories = 0
for (const file of results) {
  const rel = file.filePath.replace(process.cwd() + '/', '')
  const hits = (file.messages || []).filter((msg) => {
    if (msg.fatal) return true // parse errors have no reliable line — always fail
    return typeof msg.line === 'number' && isAdded(rel, msg.line)
  })
  if (hits.length === 0) continue
  const fatal = hits.filter((m) => m.fatal || m.severity === 2 || failOnWarning)
  const advisory = hits.filter((m) => !(m.fatal || m.severity === 2 || failOnWarning))
  if (fatal.length) {
    console.error(`\n${rel}`)
    for (const m of fatal) {
      console.error(`  ${m.line}:${m.column ?? 0}  ${m.severity === 2 ? 'error' : 'warning'}  ${m.message}  ${m.ruleId || ''}`)
      failures++
    }
  }
  advisories += advisory.length
}

if (advisories > 0) {
  console.log(
    `lint-changed-lines: ${advisories} warning(s) on added lines (advisory — legacy ` +
      `any/no-unsafe backlog, tracked for incremental burn-down, not gated).`,
  )
}
if (failures > 0) {
  console.error(`\nlint-changed-lines: ${failures} new lint error(s) on added lines. Fix these before merge.`)
  process.exit(1)
}
console.log(`lint-changed-lines: ${changed.length} changed file(s); no new errors on added lines. ✅`)
process.exit(0)
