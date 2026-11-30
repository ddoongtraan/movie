#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

tag=${1:?Usage: deploy.sh TAG /absolute/deploy/path}
root=${2:-/opt/movie}
[[ "$tag" =~ ^r[0-9]+-[a-f0-9]{12}$ ]] || exit 1
[[ "$root" =~ ^/[a-zA-Z0-9_/-]+$ && "$root" != / ]] || exit 1
release="$root/incoming/$tag"
test -f "$root/.env"
mkdir -p "$root/backups"
exec 9>"$root/deploy.lock"
flock -n 9 || { echo 'Another deployment is running'; exit 1; }
cd "$release"
sha256sum --check "movie-api-$tag.tar.gz.sha256"
docker load --input "movie-api-$tag.tar.gz"
image="movie-api:$tag"
BACKEND_IMAGE="$image" docker compose --env-file "$root/.env" -p movie -f docker-compose.prod.yml config --quiet

# Back up the existing database before startup schema changes and seeding.
docker exec postgres_db sh -c 'exec pg_dump -U "$POSTGRES_USER" -d movie_db -Fc' > "$root/backups/$tag.dump"
test -s "$root/backups/$tag.dump"
previous_image=$(docker inspect movie-api --format '{{.Image}}' 2>/dev/null || true)
previous_compose=''
if [[ -f "$root/current-compose" ]]; then previous_compose=$(cat "$root/current-compose"); fi
if [[ -n "$previous_image" ]]; then docker tag "$previous_image" "movie-api:rollback-$tag"; fi

rollback() {
  code=$?
  trap - ERR
  echo 'Deployment failed; restoring the previous backend. Database backup retained.'
  docker logs --tail 100 movie-api >&2 || true
  if [[ -n "$previous_image" && -f "$previous_compose" ]]; then
    BACKEND_IMAGE="movie-api:rollback-$tag" docker compose --env-file "$root/.env" -p movie -f "$previous_compose" up -d --no-deps api || true
  elif [[ -z "$previous_image" ]]; then
    docker rm -f movie-api || true
  fi
  # Never automatically overwrite post-migration database writes with a restore.
  exit "$code"
}
trap rollback ERR
BACKEND_IMAGE="$image" docker compose --env-file "$root/.env" -p movie -f docker-compose.prod.yml up -d --no-deps api
ready=0
for attempt in $(seq 1 60); do
  if docker exec movie-api node -e "fetch('http://127.0.0.1:3000/api/health', {signal:AbortSignal.timeout(5000)}).then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then ready=1; break; fi
  sleep 2
done
[[ "$ready" == 1 ]]
curl --fail --silent --show-error --retry 12 --retry-all-errors --retry-delay 5 --max-time 10 https://movie-api.pfxsoft.com.vn/api/health
printf '%s\n' "$release/docker-compose.prod.yml" > "$root/current-compose"
printf '%s\n' "$image" > "$root/current-image"
trap - ERR
echo "Deployed $image; database backup: $root/backups/$tag.dump"
