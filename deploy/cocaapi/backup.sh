#!/bin/sh
# Dump the CocaAPI PostgreSQL database.
#
# usage: ./backup.sh [kind]      default kind: daily
#
# Writes $BACKUPS/<kind>-<UTC time>.dump (pg_dump custom format, restore with
# pg_restore), keeps the newest $KEEP_BACKUPS dumps of that kind and prints
# the path of the new dump. update.sh calls it with kind "pre-update";
# cron.d-cocaapi-newapi-backup runs it daily.
set -eu

cd "$(dirname "$0")"

KIND=${1:-daily}
COMPOSE="docker compose -p cocaapi-newapi -f compose.new-api.yaml"
BACKUPS=${BACKUPS:-/opt/cocaapi-newapi/backups}
KEEP_BACKUPS=${KEEP_BACKUPS:-14}

# The dump holds password hashes and API keys.
umask 077
mkdir -p "$BACKUPS"
DUMP="$BACKUPS/$KIND-$(date -u +%Y%m%dT%H%M%SZ).dump"
PARTIAL="$DUMP.partial"
trap 'rm -f "$PARTIAL"' EXIT

$COMPOSE exec -T postgres pg_dump -U newapi -d newapi --format=custom > "$PARTIAL"
# A dump that pg_restore cannot list is not kept.
$COMPOSE exec -T postgres pg_restore --list < "$PARTIAL" > /dev/null
mv "$PARTIAL" "$DUMP"

ls -1t "$BACKUPS/$KIND"-*.dump | tail -n +"$((KEEP_BACKUPS + 1))" | xargs -r rm -f
echo "$DUMP"
