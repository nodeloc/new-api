#!/bin/sh
# Deploy a CocaAPI image built by .github/workflows/cocaapi-image.yml.
#
# usage: ./update.sh [image-tag]      default tag: cocaapi-latest
#
# Run it from the deployment directory that holds compose.new-api.yaml and
# .env. It pulls the image, dumps the PostgreSQL database, switches
# NEW_API_IMAGE in .env to the pulled digest, and starts the new version.
# If the new version does not answer /api/status within two minutes, the
# previous image is started again.
set -eu

cd "$(dirname "$0")"

TAG=${1:-cocaapi-latest}
IMAGE=ghcr.io/nodeloc/new-api:$TAG
COMPOSE="docker compose -p cocaapi-newapi -f compose.new-api.yaml"
PORT=$(sed -n 's/^COCAAPI_PORT=//p' .env)
PORT=${PORT:-14392}
BACKUPS=${BACKUPS:-/opt/cocaapi-newapi/backups}
KEEP_BACKUPS=${KEEP_BACKUPS:-14}

echo "==> Pulling $IMAGE"
docker pull --quiet "$IMAGE"
# Pin the digest, so .env names exactly the image that runs.
NEXT=$(docker image inspect --format '{{index .RepoDigests 0}}' "$IMAGE")
PREVIOUS=$(sed -n 's/^NEW_API_IMAGE=//p' .env)
if [ "$NEXT" = "$PREVIOUS" ]; then
  echo "Already running $NEXT"
  exit 0
fi

echo "==> Backing up the database"
mkdir -p "$BACKUPS"
DUMP="$BACKUPS/newapi-$(date -u +%Y%m%dT%H%M%SZ).dump"
$COMPOSE exec -T postgres pg_dump -U newapi -d newapi --format=custom > "$DUMP"
echo "    $DUMP ($(du -h "$DUMP" | cut -f1))"
ls -1t "$BACKUPS"/newapi-*.dump | tail -n +"$((KEEP_BACKUPS + 1))" | xargs -r rm -f

switch_to() {
  sed -i "s#^NEW_API_IMAGE=.*#NEW_API_IMAGE=$1#" .env
  $COMPOSE up -d new-api
}

answers() {
  for _ in $(seq 1 60); do
    if curl -fsS "http://127.0.0.1:$PORT/api/status" > /dev/null 2>&1; then
      return 0
    fi
    sleep 2
  done
  return 1
}

echo "==> Starting $NEXT"
switch_to "$NEXT"
if ! answers; then
  echo "!!  The new version does not answer; starting $PREVIOUS again" >&2
  docker logs --tail 40 cocaapi-newapi-new-api-1 >&2 || true
  switch_to "$PREVIOUS"
  answers || echo "!!  The previous version does not answer either" >&2
  echo "    Database backup taken before the update: $DUMP" >&2
  exit 1
fi

VERSION=$(curl -fsS "http://127.0.0.1:$PORT/api/status" |
  sed -n 's/.*"version":"\([^"]*\)".*/\1/p')
echo "==> Running $VERSION"
echo "    Previous image: $PREVIOUS"
echo "    Roll back with: $0 <previous tag>, or set NEW_API_IMAGE in .env and run"
echo "    $COMPOSE up -d new-api"
