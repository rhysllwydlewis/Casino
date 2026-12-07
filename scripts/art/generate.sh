#!/usr/bin/env bash
# Generates one image with Higgsfield Soul through the platform API and saves it as a PNG.
#
# usage: HIGGSFIELD_AUTH="Key <api-key>" scripts/art/generate.sh NAME "PROMPT" [ASPECT] [RESOLUTION]
#
# HIGGSFIELD_AUTH is the full value of the Authorization header. Keep it in your environment, never in the repository.
# Needs curl and python3. Output: ./NAME.png
set -euo pipefail
name=$1; prompt=$2; ar=${3:-1:1}; res=${4:-1080p}
: "${HIGGSFIELD_AUTH:?Set HIGGSFIELD_AUTH to the Authorization header value}"
host=https://platform.higgsfield.ai
body=$(python3 -c 'import json,sys;print(json.dumps({"prompt":sys.argv[1],"aspect_ratio":sys.argv[2],"resolution":sys.argv[3]}))' "$prompt" "$ar" "$res")
resp=$(curl -fsS -m 40 -X POST "$host/higgsfield-ai/soul/standard" -H "Authorization: $HIGGSFIELD_AUTH" -H 'Content-Type: application/json' -d "$body")
id=$(printf '%s' "$resp" | python3 -c 'import json,sys;print(json.load(sys.stdin)["request_id"])')
for _ in $(seq 1 60); do
  s=$(curl -fsS -m 30 -H "Authorization: $HIGGSFIELD_AUTH" "$host/requests/$id/status")
  st=$(printf '%s' "$s" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("status"))')
  case $st in
    completed)
      url=$(printf '%s' "$s" | python3 -c 'import json,sys;print(json.load(sys.stdin)["images"][0]["url"])')
      curl -fsS -m 90 -o "$name.png" "$url"; echo "$name ok"; exit 0;;
    failed|nsfw|canceled) echo "$name $st" >&2; exit 1;;
  esac
  sleep 4
done
echo "$name timed out" >&2; exit 1
