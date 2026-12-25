#!/usr/bin/env bash
set -euo pipefail

# Symlink all skills in ./skills/* into local AI agent skill directories.
# Usage:
#   ./install.sh            # Install / update symlinks
#   ./install.sh --status   # Show current symlink status
#   ./install.sh --uninstall # Remove symlinks pointing to this repo

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILLS_SRC="${REPO_ROOT}/skills"

TARGET_DIRS=(
  "${HOME}/.agents/skills"
  "${HOME}/.gemini/config/skills"
  "${HOME}/.claude/skills"
  "${HOME}/.codex/skills"
)

MODE="install"
case "${1:-}" in
  ""|--install) MODE="install" ;;
  --status) MODE="status" ;;
  --uninstall) MODE="uninstall" ;;
  -h|--help)
    echo "Usage: $0 [--install|--status|--uninstall]"
    exit 0
    ;;
  *)
    echo "Error: unknown option '$1'" >&2
    exit 1
    ;;
esac

if [[ ! -d "$SKILLS_SRC" ]]; then
  echo "Error: skills directory not found at ${SKILLS_SRC}" >&2
  exit 1
fi

for skill_dir in "${SKILLS_SRC}"/*/; do
  [[ -f "${skill_dir}SKILL.md" ]] || continue
  skill_name="$(basename "$skill_dir")"
  skill_path="${skill_dir%/}"

  for target_root in "${TARGET_DIRS[@]}"; do
    [[ -d "$target_root" ]] || continue
    link_path="${target_root}/${skill_name}"

    if [[ "$MODE" == "install" ]]; then
      ln -sfn "$skill_path" "$link_path"
      echo "LINKED   ${link_path} -> ${skill_path}"
    elif [[ "$MODE" == "status" ]]; then
      if [[ -L "$link_path" ]]; then
        echo "OK       ${link_path} -> $(readlink "$link_path")"
      elif [[ -e "$link_path" ]]; then
        echo "CONFLICT ${link_path} (exists and is not a symlink)"
      else
        echo "MISSING  ${link_path}"
      fi
    elif [[ "$MODE" == "uninstall" ]]; then
      if [[ -L "$link_path" && "$(readlink "$link_path")" == "$skill_path" ]]; then
        rm -f "$link_path"
        echo "REMOVED  ${link_path}"
      fi
    fi
  done
done
