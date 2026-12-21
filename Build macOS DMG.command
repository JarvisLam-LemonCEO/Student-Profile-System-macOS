#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
# Also support Node installed through nvm when launched from Finder.
if ! command -v node >/dev/null 2>&1 && [ -s "$HOME/.nvm/nvm.sh" ]; then
  set +u
  . "$HOME/.nvm/nvm.sh"
  nvm use --silent default || true
  set -u
fi
if [ "$(uname -s)" != Darwin ]; then echo 'This DMG build script must run on macOS.' >&2; exit 1; fi
if [ "$(sw_vers -productVersion | cut -d. -f1)" -lt 13 ]; then echo 'macOS 13 Ventura or later is required.' >&2; exit 1; fi
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Install Node.js 22.13+ or 24 LTS from https://nodejs.org/ and run again.' >&2; exit 1
fi
node -e 'const [a,b] = process.versions.node.split(".").map(Number); if (a<22 || (a===22 && b<13)) { console.error("Node.js 22.13+ required"); process.exit(1); }'
case "${1:-$(uname -m)}" in
  arm64|--arm64) arch=(--arm64);;
  x86_64|x64|--x64) arch=(--x64);;
  both|--both) arch=(--arm64 --x64);;
  *) echo 'Usage: Build macOS DMG.command [--arm64|--x64|--both]' >&2; exit 2;;
esac
printf '\n[1/4] Installing original frontend dependencies...\n'
npm ci --no-audit --no-fund
printf '\n[2/4] Building the original React interface...\n'
npm run build -- --base=./ --outDir desktop/renderer --emptyOutDir
printf '\n[3/4] Installing desktop packaging dependencies and testing SQLite...\n'
npm --prefix desktop install --no-audit --no-fund
npm --prefix desktop test
printf '\n[4/4] Building macOS DMG...\n'
# Local ad-hoc signing only; no Apple Developer account required for local builds.
export CSC_IDENTITY_AUTO_DISCOVERY=false
npm --prefix desktop run dist:mac -- "${arch[@]}"
printf '\nBuild complete. Installers are in: %s/release\n' "$PWD"
open "$PWD/release"
