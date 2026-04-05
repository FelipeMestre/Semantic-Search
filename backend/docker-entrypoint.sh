#!/bin/sh
set -eu

echo "[backend-entrypoint] Running database migrations..."
node --import tsx ./node_modules/@mikro-orm/cli/cli.js migration:up --config ./mikro-orm.config.ts

echo "[backend-entrypoint] Starting backend..."
exec pnpm start:prod
