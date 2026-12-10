#!/usr/bin/env bash
# 실험 집계용 Workers KV 네임스페이스를 찾거나 만들고, 배포 직전에 wrangler.toml에 바인딩을 붙인다.
# 네임스페이스 ID는 비밀이 아니지만 계정마다 달라서 저장소에 고정하지 않는다.
# 필요: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID (Workers KV Storage 편집 권한)
set -euo pipefail

TITLE="runcrew-experiments"
API="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/storage/kv/namespaces"
auth=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")

id=$(curl -fsS "${auth[@]}" "$API?per_page=100" | jq -r --arg t "$TITLE" '.result[] | select(.title == $t) | .id' | head -1)
if [ -z "$id" ]; then
  id=$(curl -fsS "${auth[@]}" -H "Content-Type: application/json" -X POST "$API" -d "{\"title\":\"$TITLE\"}" | jq -r '.result.id')
  echo "created KV namespace $TITLE"
fi
[ -n "$id" ] && [ "$id" != "null" ] || { echo "::error::KV 네임스페이스를 찾거나 만들지 못했습니다"; exit 1; }

cd "$(dirname "$0")"
printf '\n[[kv_namespaces]]\nbinding = "EXPERIMENT_KV"\nid = "%s"\n' "$id" >> wrangler.toml
echo "bound EXPERIMENT_KV → $TITLE"
