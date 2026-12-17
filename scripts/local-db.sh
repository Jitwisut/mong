#!/bin/sh
set -eu
root="$PWD/.local-postgres"
if [ "${1:-start}" = stop ]; then
  exec pg_ctl -D "$root/data" stop -m fast
fi
mkdir -p "$root"
chmod 700 "$root"
if [ ! -f "$root/data/PG_VERSION" ]; then
  initdb -D "$root/data" --auth-local=trust --auth-host=reject -E UTF8 --locale=C >/dev/null
fi
if ! pg_ctl -D "$root/data" status >/dev/null; then
  pg_ctl -D "$root/data" -l "$root/server.log" -o "-k '$root' -p 56382 -h ''" start
fi
export DATABASE_URL="postgresql://localhost/postgres?host=$root&port=56382"
export DATABASE_SSL=false
unset DIRECT_URL
node scripts/db-migrate.mjs
if [ ! -f "$root/seeded" ]; then
  node --import tsx scripts/db-seed.ts
  touch "$root/seeded"
fi
if ! grep -q '^DATABASE_URL=' .env.local 2>/dev/null; then
  printf '\nDATABASE_URL="%s"\n' "$DATABASE_URL" >> .env.local
fi
