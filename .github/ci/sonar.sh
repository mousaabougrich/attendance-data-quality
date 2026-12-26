#!/usr/bin/env bash
# Run only on a fresh GitHub-hosted Linux VM. No persistent server credentials.
set -euo pipefail
export SONAR_HOST_URL=http://127.0.0.1:9000
server=sonarqube@sha256:823d10b1fb7b1524c9abd339f13caefbe52a5d1e26f5b3d436099b0aa7e941dc
scanner=sonarsource/sonar-scanner-cli@sha256:8bb84373f00346f9a579adb7ccb2999f8cd050ab7167fa9ae08a16069de03c84
sudo sysctl -w vm.max_map_count=524288
docker run -d --name quality -p 127.0.0.1:9000:9000 --ulimit nofile=131072:131072 "$server"
trap 'docker rm -fv quality >/dev/null' EXIT
docker pull "$scanner"
for i in {1..90}; do
  if curl -fs "$SONAR_HOST_URL/api/system/status" | jq -e '.status=="UP"' >/dev/null; then
    break
  fi
  if [[ $i == 90 ]]; then docker logs --tail 60 quality; exit 1; fi
  sleep 2
done
password=$(openssl rand -hex 24)Aa1!
echo "::add-mask::$password"
curl -fsS -u admin:admin -d "login=admin&previousPassword=admin&password=$password" "$SONAR_HOST_URL/api/users/change_password"
SONAR_TOKEN=$(curl -fsS -u "admin:$password" -d name=ci "$SONAR_HOST_URL/api/user_tokens/generate" | jq -er '.token')
echo "::add-mask::$SONAR_TOKEN"
export SONAR_TOKEN
# Isolate scanner output from the read-only checkout and omit GitHub event variables.
result=0
docker run --rm --network host -e SONAR_HOST_URL -e SONAR_TOKEN \
  -v "$PWD:/usr/src:ro" -w /usr/src "$scanner" \
  -Dsonar.working.directory=/tmp/mousaaid-scan || result=$?
python .github/ci/sonar_report.py
exit "$result"
