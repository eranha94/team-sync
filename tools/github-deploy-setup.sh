#!/usr/bin/env bash
# One-time: lets GitHub Actions deploy hosting for this project, without any key or password.
# GitHub may only deploy the website (no database or sign-in access), and only from
# the "firebase" branch of eranha94/team-sync. Safe to run again.
# Usage (Cloud Shell): bash tools/github-deploy-setup.sh nightmarecamp-fc
set -euo pipefail
P="${1:?missing project id}"; REPO="eranha94/team-sync"; BRANCH="refs/heads/firebase"
SA="github-deploy@$P.iam.gserviceaccount.com"
q() { "$@" >/dev/null 2>&1; }

echo "== Google services"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com --project "$P"

echo "== Deploy account (website only)"
q gcloud iam service-accounts describe "$SA" --project "$P" || gcloud iam service-accounts create github-deploy --display-name "GitHub deploy - hosting only" --project "$P"
for role in roles/firebasehosting.admin roles/firebase.viewer roles/serviceusage.serviceUsageConsumer; do
  # A new account takes a little while to become visible to permissions
  for try in 1 2 3 4 5 6 7 8 9 10 11 12; do
    q gcloud projects add-iam-policy-binding "$P" --member "serviceAccount:$SA" --role "$role" --condition=None --quiet && break
    [ "$try" = 12 ] && { echo "Could not add $role. Wait a minute and run this again."; exit 1; }
    echo "   waiting for the new account..."; sleep 10
  done
done

echo "== GitHub trust"
q gcloud iam workload-identity-pools describe github --location global --project "$P" ||
  gcloud iam workload-identity-pools create github --location global --display-name GitHub --project "$P"
q gcloud iam workload-identity-pools providers describe github --location global --workload-identity-pool github --project "$P" ||
  gcloud iam workload-identity-pools providers create-oidc github --location global --workload-identity-pool github --project "$P" \
    --issuer-uri "https://token.actions.githubusercontent.com" \
    --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
    --attribute-condition "assertion.repository=='$REPO' && assertion.ref=='$BRANCH'"
NUM="$(gcloud projects describe "$P" --format='value(projectNumber)')"
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$P" --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" --quiet >/dev/null

echo
echo "Done. Send Claude this line:  PROJECT_NUMBER=$NUM"
