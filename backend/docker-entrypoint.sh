#!/bin/sh
set -e

export PATH="/app/node_modules/.bin:$PATH"

# Write runtime env vars to .env so Prisma CLI can auto-load them
# (WASM fallback binary does not read OS environment directly)
printf "DATABASE_URL=%s\nJWT_SECRET=%s\n" "$DATABASE_URL" "$JWT_SECRET" > /app/.env

echo "Running database migrations..."
prisma migrate deploy

echo "Seeding database..."
prisma db seed

echo "Starting server..."
exec node dist/main
