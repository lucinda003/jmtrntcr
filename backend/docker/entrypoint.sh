#!/bin/sh
set -e

echo "Starting Laravel application..."

# Wait for database to be ready
echo "Waiting for database..."
until php artisan migrate:status 2>/dev/null; do
  echo "Database not ready yet, waiting..."
  sleep 2
done

# Run migrations
echo "Running migrations..."
php artisan migrate --force

# Clear and cache config
echo "Optimizing application..."
php artisan config:cache
php artisan route:cache
php artisan view:cache

echo "Application ready!"

# Start supervisor
exec "$@"
