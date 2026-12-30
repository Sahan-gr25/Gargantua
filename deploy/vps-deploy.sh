#!/bin/bash
# Installed by hand on the VPS as /opt/gargantua/deploy.sh. It is the only thing
# the GitHub deploy key can run (see README.md here).
#
# Reads the website's code as a tar on stdin. Builds it, tries it out next to the
# running site, and only then switches over. If the new version fails, the
# running one stays or comes back. The compose file and production.env on the
# server are never replaced from GitHub.
set -euo pipefail

DIR=${GARGANTUA_DIR:-/opt/gargantua}
IMAGE=gargantua-web
TRIAL=gargantua-web-trial
TRIES=${GARGANTUA_TRIES:-30}
commit=${SSH_ORIGINAL_COMMAND:-}

# Finish the switch, or the way back, even if GitHub's connection drops.
trap '' HUP PIPE
say() { echo "$*" 2>/dev/null || true; }

[[ $commit =~ ^[0-9a-f]{40,64}$ ]] || { echo "Expected a commit id."; exit 2; }

exec 9>"$DIR/.deploy.lock"
flock -n 9 || { echo "Another website deploy is running."; exit 3; }

cleanup() { docker rm -f "$TRIAL" >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup

start_live() { docker compose -f "$DIR/docker-compose.yml" up -d --no-build >"$DIR/deploy.log" 2>&1; }

# Home page and database must both answer.
works() {
  for _ in $(seq "$TRIES"); do
    if docker exec "$1" node -e "
      Promise.all(['/', '/api/services/'].map(p => fetch('http://127.0.0.1:3000' + p)))
        .then(r => process.exit(r.every(x => x.ok) ? 0 : 1), () => process.exit(1))" 2>/dev/null
    then return 0; fi
    sleep 2
  done
  return 1
}

say "Building $commit"
head -c 209715200 | docker build -q -t "$IMAGE:next" --label "commit=$commit" \
  --build-arg NEXT_PUBLIC_SITE_URL=https://gargantuasoftwaresolutions.com -

say "Trying it out"
docker run -d --name "$TRIAL" --env-file "$DIR/production.env" \
  --memory 1g --memory-swap 1g --cpus 1 --pids-limit 256 \
  --cap-drop ALL --security-opt no-new-privileges:true "$IMAGE:next" >/dev/null
if ! works "$TRIAL"; then
  say "The new version does not work. The live site was not changed."
  exit 1
fi
cleanup

say "Switching over"
docker tag "$IMAGE:latest" "$IMAGE:previous"
docker tag "$IMAGE:next" "$IMAGE:latest"
if start_live && works gargantua-web; then
  say "Live: $commit"
  exit 0
fi

say "The switch failed. Going back to the previous version."
docker tag "$IMAGE:previous" "$IMAGE:latest"
start_live || true
works gargantua-web && say "The previous version is live again."
exit 1
