#!/bin/sh
set -e

echo "Starting JMT Car Rental Backend..."

# Run migrations automatically
echo "Running database migrations..."
php artisan migrate --force

echo "Migrations complete!"

# Start supervisor
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
