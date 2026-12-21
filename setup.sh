#!/usr/bin/env bash
# First-time setup in Google Cloud Shell. Safe to run again.
# Usage: bash setup.sh PROJECT_ID MANAGER_GMAIL
set -euo pipefail
cd "$(dirname "$0")"
PROJECT="${1:?missing project id}"
EMAIL="$(printf '%s' "${2:?missing manager Gmail address}" | tr 'A-Z' 'a-z')"
[[ "$PROJECT" =~ ^[a-z0-9-]+$ && "$EMAIL" =~ ^[a-z0-9._+-]+@[a-z0-9.-]+$ ]] || { echo "Bad project id or email"; exit 1; }
FB="npx -y firebase-tools@16"
F="--project $PROJECT --non-interactive"

$FB projects:list --json | grep -q "\"projectId\": \"$PROJECT\"" || $FB projects:create "$PROJECT" --display-name NightmareCamp --non-interactive

cat > .firebaserc <<JSON
{"projects":{"default":"$PROJECT"},"targets":{"$PROJECT":{"hosting":{"live":["$PROJECT"],"test":["$PROJECT-test"]}}}}
JSON
sed "s/__ADMIN_EMAIL__/$EMAIL/" firestore.rules.template > firestore.rules
sed "s/__ADMIN_EMAIL__/$EMAIL/" firebase.json > firebase.setup.json

echo "== Web app"
$FB apps:list WEB $F 2>/dev/null | grep -q "1:" || $FB apps:create WEB nightmarecamp $F
APP="$($FB apps:list WEB $F --json | node -pe 'JSON.parse(require("fs").readFileSync(0)).result[0].appId')"
$FB apps:sdkconfig WEB "$APP" $F --json | node -e '
const c=JSON.parse(require("fs").readFileSync(0)).result.sdkConfig;
require("fs").writeFileSync("public/app/config.js","window.NC_CONFIG="+JSON.stringify(c)+";\n")'

echo "== Database"
$FB firestore:databases:list $F 2>/dev/null | grep -q "(default)" || $FB firestore:databases:create "(default)" --location europe-west1 $F
echo "== Test site"
$FB hosting:sites:list $F | grep -q -- "$PROJECT-test" || $FB hosting:sites:create "$PROJECT-test" $F
echo "== Sign-in and rules"
$FB deploy --only auth,firestore:rules --config firebase.setup.json $F
rm -f firebase.setup.json

echo "== Allowed sign-in domains"
TOKEN="$(gcloud auth print-access-token)"
API="https://identitytoolkit.googleapis.com/admin/v2/projects/$PROJECT/config"
curl -sSf -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" "$API" \
 | node -pe 'const d=new Set(JSON.parse(require("fs").readFileSync(0)).authorizedDomains||[]);for(const x of process.argv.slice(1))d.add(x);JSON.stringify({authorizedDomains:[...d]})' "$PROJECT-test.web.app" nightmare-camp.com www.nightmare-camp.com \
 | curl -sSf -X PATCH -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJECT" -H "Content-Type: application/json" -d @- "$API?updateMask=authorizedDomains" >/dev/null

echo "== Test site upload"
$FB deploy --only hosting:test $F
echo
echo "DONE: https://$PROJECT-test.web.app"
