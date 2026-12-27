#!/usr/bin/env bash
# Checks for the agent hooks. Run from anywhere in the repo, with paths relative to its root.
#   --quick <file>...   type check and the tests related to the files
#   --branch <base>     type check and build the whole project, lint and test the files changed since <base>
#   --fix <file>...     apply the ESLint fixes
#   --format <file>...  same as --fix: the repo has no formatter
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

# The front source paths among the arguments, deleted files included.
source_paths() {
  local path
  for path in "$@"; do
    [[ "$path" =~ ^src/.*\.(ts|tsx|js|jsx)$ ]] && echo "$path"
  done
  return 0
}

# ESLint and Jest can only read the source files that still exist.
source_files() {
  local path
  for path in $(source_paths "$@"); do
    [[ -f "$path" ]] && echo "$path"
  done
  return 0
}

type_check() {
  npx tsc --noEmit
}

lint() {
  (( $# == 0 )) || npx eslint "$@"
}

fix() {
  (( $# == 0 )) || npx eslint --fix "$@"
}

related_tests() {
  (( $# == 0 )) || CI=true npx react-scripts test --watchAll=false --passWithNoTests --findRelatedTests "$@"
}

# The cache is deleted first because a stale one hides or invents warnings.
build() {
  rm -rf node_modules/.cache
  CI=true npm run build
}

mode="${1:-}"
shift || true
case "$mode" in
  --quick)
    mapfile -t paths < <(source_paths "$@")
    (( ${#paths[@]} == 0 )) && exit 0
    # A deleted file can break an import, so it still needs the type check.
    type_check
    mapfile -t files < <(source_files "$@")
    related_tests "${files[@]}"
    ;;
  --branch)
    base="${1:?--branch needs a base commit}"
    changed_files="$(git diff --name-only "$base")"
    mapfile -t files < <(source_files $changed_files)
    type_check
    lint "${files[@]}"
    related_tests "${files[@]}"
    build
    ;;
  --fix | --format)
    mapfile -t files < <(source_files "$@")
    fix "${files[@]}"
    ;;
  *)
    echo "usage: $0 --quick <file>... | --branch <base> | --fix <file>... | --format <file>..." >&2
    exit 64
    ;;
esac
