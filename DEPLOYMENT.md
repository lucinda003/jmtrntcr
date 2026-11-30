# JMT Car Rental - Production Deployment Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Server Requirements](#server-requirements)
3. [Pre-Deployment Checklist](#pre-deployment-checklist)
4. [Backend Deployment](#backend-deployment)
5. [Frontend Deployment](#frontend-deployment)
6. [Post-Deployment Testing](#post-deployment-testing)
7. [Backup and Recovery](#backup-and-recovery)
8. [Monitoring](#monitoring)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **PHP**: Version 8.3 or higher
- **Composer**: Latest version
- **Node.js**: Version 18 or higher
- **npm**: Version 9 or higher
- **PostgreSQL**: Version 14 or higher
- **Web Server**: Nginx (recommended) or Apache
- **Process Manager**: Supervisor (for queue workers, if needed)

### Required Accounts/Services
- Domain name and DNS configuration
- SSL/TLS certificate (Let's Encrypt recommended)
- Email service (SMTP, SendGrid, or similar)
- Backup storage (optional but recommended)
- Monitoring service (optional but recommended)

---

## Server Requirements

### Minimum Specifications
- **CPU**: 2 cores
- **RAM**: 2GB (4GB recommended)
- **Storage**: 20GB SSD
- **Network**: Stable internet connection

### For Production (20-50 concurrent users)
- **CPU**: 4 cores
- **RAM**: 8GB
- **Storage**: 50GB SSD
- **Network**: High-speed internet

### PHP Extensions Required
```bash
php -m | grep -E 'PDO|pdo_pgsql|mbstring|openssl|tokenizer|xml|ctype|json|bcmath'
```

Required extensions:
- PDO
- pdo_pgsql
- mbstring
- openssl
- tokenizer
- xml
- ctype
- json
- bcmath

---

## Pre-Deployment Checklist

### 🔴 CRITICAL - Security
- [ ] Changed all default admin passwords
- [ ] Removed test/development seeders from production
- [ ] Set `APP_DEBUG=false` in production `.env`
- [ ] Set `APP_ENV=production` in production `.env`
- [ ] Generated strong `APP_KEY` using `php artisan key:generate`
- [ ] Configured secure database credentials
- [ ] Configured CORS for production domain only
- [ ] Set Sanctum token expiration (24 hours recommended)
- [ ] Configured rate limiting
- [ ] SSL/HTTPS certificate installed and configured

### 🟠 HIGH PRIORITY - Configuration
- [ ] Created production `.env` file (never commit to git!)
- [ ] Configured PostgreSQL database
- [ ] Configured email service (SMTP settings)
- [ ] Set correct `APP_URL` and frontend URL
- [ ] Configured frontend `.env` with production API URL
- [ ] Set proper file permissions
- [ ] Configured web server (Nginx/Apache)

### 🟡 RECOMMENDED - Operations
- [ ] Set up automated database backups
- [ ] Configured application monitoring
- [ ] Set up server monitoring
- [ ] Configured log rotation
- [ ] Tested backup restoration procedure
- [ ] Documented rollback procedure
- [ ] Set up alerting for critical errors

---

## Backend Deployment

### Step 1: Prepare Server

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Install PHP 8.3 and required extensions
sudo apt install -y php8.3 php8.3-cli php8.3-fpm php8.3-pgsql php8.3-mbstring \
  php8.3-xml php8.3-bcmath php8.3-curl php8.3-zip php8.3-gd

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install Composer
curl -sS https://getcomposer.org/installer | php
sudo mv composer.phar /usr/local/bin/composer

# Install Nginx
sudo apt install -y nginx

# Install Supervisor (for queue workers)
sudo apt install -y supervisor
```

### Step 2: Create Database

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE USER jmt_app WITH PASSWORD 'YOUR_STRONG_PASSWORD_HERE';
CREATE DATABASE jmt_car_rental OWNER jmt_app;
GRANT ALL PRIVILEGES ON DATABASE jmt_car_rental TO jmt_app;
\q
```

### Step 3: Deploy Backend Code

```bash
# Create application directory
sudo mkdir -p /var/www/jmt-car-rental
cd /var/www/jmt-car-rental

# Clone or upload your backend code
# (Use git, rsync, or FTP to get your code here)
# Example with git:
git clone https://your-repo-url.git backend
cd backend

# Install dependencies (production only)
composer install --optimize-autoloader --no-dev

# Create production .env file
cp .env.example .env
nano .env  # Edit with production values
```

### Step 4: Configure Production `.env`

**CRITICAL: Never commit this file to version control!**

```env
# Application
APP_NAME="JMT Car Rental"
APP_ENV=production
APP_KEY=base64:GENERATE_THIS_WITH_php_artisan_key:generate
APP_DEBUG=false
APP_URL=https://your-domain.com

# Database
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=jmt_car_rental
DB_USERNAME=jmt_app
DB_PASSWORD=YOUR_STRONG_DATABASE_PASSWORD

# Log Level (error or critical for production)
LOG_LEVEL=error

# Sanctum
SANCTUM_TOKEN_EXPIRATION=1440
SANCTUM_STATEFUL_DOMAINS=your-domain.com

# CORS
CORS_ALLOWED_ORIGINS=https://your-frontend-domain.com

# Email (configure with your SMTP provider)
MAIL_MAILER=smtp
MAIL_HOST=smtp.your-provider.com
MAIL_PORT=587
MAIL_USERNAME=your-email@domain.com
MAIL_PASSWORD=your-email-password
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@your-domain.com
MAIL_FROM_NAME="${APP_NAME}"

# Queue Connection (use 'database' or 'redis' for production)
QUEUE_CONNECTION=database

# Cache Driver (use 'redis' or 'database' for production)
CACHE_STORE=database

# DO NOT SET THESE IN PRODUCTION (for security):
# SUPER_ADMIN_EMAIL=
# SUPER_ADMIN_PASSWORD=
# ADMIN_EMAIL=
# ADMIN_PASSWORD=
```

### Step 5: Run Migrations and Optimize

```bash
# Generate application key
php artisan key:generate

# Run migrations
php artisan migrate --force

# Clear and cache configuration
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Set proper permissions
sudo chown -R www-data:www-data /var/www/jmt-car-rental
sudo chmod -R 755 /var/www/jmt-car-rental
sudo chmod -R 775 /var/www/jmt-car-rental/backend/storage
sudo chmod -R 775 /var/www/jmt-car-rental/backend/bootstrap/cache
```

### Step 6: Create Admin User (Production)

**IMPORTANT: Do this MANUALLY in production, never use seeders!**

```bash
php artisan tinker
```

Then in Tinker:
```php
$user = new App\Models\User();
$user->name = 'Super Admin';
$user->email = 'your-secure-email@domain.com';
$user->password = bcrypt('YOUR_VERY_STRONG_PASSWORD');
$user->role = 'super_admin';
$user->is_active = true;
$user->save();
exit
```

### Step 7: Configure Nginx

```bash
sudo nano /etc/nginx/sites-available/jmt-car-rental
```

Nginx configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    root /var/www/jmt-car-rental/backend/public;

    index index.php;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # Rate Limiting
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req zone=api_limit burst=20 nodelay;

    charset utf-8;

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location = /favicon.ico { access_log off; log_not_found off; }
    location = /robots.txt  { access_log off; log_not_found off; }

    error_page 404 /index.php;

    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php8.3-fpm.sock;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        include fastcgi_params;
        fastcgi_hide_header X-Powered-By;
    }

    location ~ /\.(?!well-known).* {
        deny all;
    }

    # Increase upload size if needed
    client_max_body_size 20M;
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/jmt-car-rental /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Frontend Deployment

### Step 1: Build Frontend

On your development machine or CI/CD:

```bash
cd frontend

# Create production .env
nano .env.production
```

Production `.env.production`:
```env
VITE_API_URL=https://your-api-domain.com/api
VITE_APP_NAME="JMT Car Rental"
```

Build the application:
```bash
# Install dependencies
npm ci

# Build for production
npm run build

# The built files will be in the 'dist' directory
```

### Step 2: Deploy to Server

```bash
# Upload the dist directory to your server
rsync -avz dist/ user@your-server:/var/www/jmt-car-rental/frontend/

# Or use scp:
scp -r dist/* user@your-server:/var/www/jmt-car-rental/frontend/
```

### Step 3: Configure Nginx for Frontend

```bash
sudo nano /etc/nginx/sites-available/jmt-frontend
```

```nginx
server {
    listen 80;
    server_name your-frontend-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-frontend-domain.com;
    root /var/www/jmt-car-rental/frontend;

    index index.html;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/your-frontend-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-frontend-domain.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/javascript application/xml+rss application/json;
}
```

Enable and restart:
```bash
sudo ln -s /etc/nginx/sites-available/jmt-frontend /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## Post-Deployment Testing

### 1. Health Check
```bash
curl https://your-domain.com/up
# Expected: 200 OK
```

### 2. API Connectivity
```bash
curl https://your-domain.com/api/vehicles
# Expected: 401 Unauthorized (auth required)
```

### 3. Rate Limiting Test
```bash
# Test login rate limit
for i in {1..10}; do
  curl -X POST https://your-domain.com/api/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}'
done
# Expected: 429 Too Many Requests after 5 attempts
```

### 4. Frontend Test
- Visit frontend URL
- Check browser console for errors
- Test login functionality
- Create test booking
- Verify CRUD operations

### 5. Database Connection
```bash
cd /var/www/jmt-car-rental/backend
php artisan tinker
>>> DB::connection()->getPdo();
# Should show PDO connection object
```

### 6. Performance Test
```bash
ab -n 100 -c 10 https://your-domain.com/up
# Check response times
```

---

## Backup and Recovery

### Automated Database Backups

Create backup script:
```bash
sudo nano /usr/local/bin/backup-jmt-db.sh
```

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/jmt-car-rental"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DB_NAME="jmt_car_rental"
DB_USER="jmt_app"

mkdir -p $BACKUP_DIR

# Backup database
PGPASSWORD="your_db_password" pg_dump -U $DB_USER -h localhost $DB_NAME | gzip > $BACKUP_DIR/db_backup_$TIMESTAMP.sql.gz

# Keep only last 30 days of backups
find $BACKUP_DIR -name "db_backup_*.sql.gz" -mtime +30 -delete

echo "Backup completed: db_backup_$TIMESTAMP.sql.gz"
```

Make it executable:
```bash
sudo chmod +x /usr/local/bin/backup-jmt-db.sh
```

Schedule daily backups:
```bash
sudo crontab -e
```

Add this line:
```
0 2 * * * /usr/local/bin/backup-jmt-db.sh >> /var/log/jmt-backup.log 2>&1
```

### Database Restore

```bash
# Restore from backup
gunzip < /var/backups/jmt-car-rental/db_backup_TIMESTAMP.sql.gz | \
  PGPASSWORD="your_db_password" psql -U jmt_app -h localhost jmt_car_rental
```

### Application Backup

```bash
# Backup application code and uploads
tar -czf /var/backups/jmt-app-$(date +%Y%m%d).tar.gz \
  /var/www/jmt-car-rental/backend \
  --exclude='vendor' \
  --exclude='node_modules'
```

---

## Monitoring

### Application Monitoring

Install error tracking (optional but recommended):
```bash
composer require sentry/sentry-laravel
```

Configure in `.env`:
```env
SENTRY_LARAVEL_DSN=your-sentry-dsn
```

### Server Monitoring

Monitor key metrics:
- CPU usage
- RAM usage
- Disk space
- Database connections
- Response times
- Error rates

Basic monitoring script:
```bash
# Check disk space
df -h

# Check memory
free -m

# Check database connections
sudo -u postgres psql -c "SELECT count(*) FROM pg_stat_activity;"

# Check application logs
tail -f /var/www/jmt-car-rental/backend/storage/logs/laravel.log
```

### Log Monitoring

View application logs:
```bash
tail -f /var/www/jmt-car-rental/backend/storage/logs/laravel.log
```

View web server logs:
```bash
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log
```

---

## Troubleshooting

### Application Not Loading
1. Check Nginx status: `sudo systemctl status nginx`
2. Check PHP-FPM status: `sudo systemctl status php8.3-fpm`
3. Check permissions: Ensure www-data owns the files
4. Check logs: `/var/log/nginx/error.log`

### Database Connection Errors
1. Verify PostgreSQL is running: `sudo systemctl status postgresql`
2. Check `.env` database credentials
3. Test connection: `php artisan tinker` → `DB::connection()->getPdo();`
4. Check PostgreSQL logs: `/var/log/postgresql/postgresql-14-main.log`

### 500 Internal Server Error
1. Enable debug mode temporarily: `APP_DEBUG=true` in `.env`
2. Check Laravel logs: `storage/logs/laravel.log`
3. Clear cache: `php artisan cache:clear && php artisan config:clear`
4. Check file permissions

### Rate Limiting Too Aggressive
1. Adjust rates in `app/Providers/AppServiceProvider.php`
2. Clear cache: `php artisan cache:clear`
3. Restart web server: `sudo systemctl restart nginx`

### CORS Errors
1. Verify `CORS_ALLOWED_ORIGINS` in backend `.env`
2. Check frontend is using correct API URL
3. Clear browser cache
4. Check Nginx CORS headers

---

## Rollback Procedure

### Emergency Rollback

```bash
# 1. Switch to previous stable version
cd /var/www/jmt-car-rental/backend
git checkout <previous-stable-commit>

# 2. Restore dependencies
composer install --optimize-autoloader --no-dev

# 3. Rollback database if migrations ran
php artisan migrate:rollback --step=1

# 4. Clear caches
php artisan config:clear
php artisan cache:clear
php artisan route:clear
php artisan view:clear

# 5. Restart services
sudo systemctl restart php8.3-fpm
sudo systemctl restart nginx
```

---

## Security Checklist

- [ ] Firewall configured (UFW or iptables)
- [ ] SSH key-based authentication only
- [ ] Fail2ban installed and configured
- [ ] Regular security updates scheduled
- [ ] Database not exposed to public internet
- [ ] Strong passwords for all accounts
- [ ] Rate limiting configured
- [ ] SSL/TLS certificates auto-renewing
- [ ] Application logs monitored for suspicious activity
- [ ] Backup encryption enabled

---

## Support & Maintenance

### Weekly Tasks
- Review error logs
- Check disk space
- Monitor response times
- Review failed login attempts

### Monthly Tasks
- Update dependencies (after testing in staging)
- Review and optimize database
- Audit user accounts
- Review backup restoration procedures
- Security audit

---

**For assistance or questions, refer to the application documentation or contact the development team.**


---

## Automated Backup System

### Creating Backups

The application includes automated backup commands that work on managed hosting:

```bash
# Create a database backup
php artisan backup:database

# Create a compressed backup
php artisan backup:database --compress
```

Backups are stored in `storage/app/backups/` with timestamps (e.g., `backup-20261130-143022.sql`).

### Syncing to Remote Storage

Configure remote backup storage in your `.env`:

```env
BACKUP_REMOTE_HOST=your-remote-server.com
BACKUP_REMOTE_USER=your-username
BACKUP_REMOTE_PATH=/path/to/remote/backups
BACKUP_SSH_KEY_PATH=/path/to/ssh/key  # optional
```

Sync backups to remote storage:

```bash
# Sync all backups
php artisan backup:sync-remote

# Sync specific backup
php artisan backup:sync-remote backup-20261130-143022.sql

# Use scp instead of rsync
php artisan backup:sync-remote --method=scp
```

### Restoring from Backup

**⚠️ WARNING: This will replace your current database!**

```bash
# List available backups
ls storage/app/backups/

# Restore from backup
php artisan backup:restore backup-20261130-143022.sql
```

The restore command automatically:
- Creates a safety backup before restoring
- Drops and recreates the database
- Restores data from the backup file
- Runs migrations to ensure schema is current

### Scheduling Automated Backups

#### On Managed Hosting (cPanel/Plesk)

Use the control panel's cron job interface:

**Command:**
```bash
cd /path/to/your/app/backend && php artisan backup:database --compress && php artisan backup:sync-remote
```

**Schedule:** Daily at 2:00 AM
```
0 2 * * * cd /path/to/your/app/backend && php artisan backup:database --compress && php artisan backup:sync-remote
```

#### On VPS with Crontab

Edit crontab:
```bash
crontab -e
```

Add this line:
```
0 2 * * * cd /var/www/jmt-car-rental/backend && php artisan backup:database --compress && php artisan backup:sync-remote >> /var/log/backup.log 2>&1
```

### Backup Retention

Backups older than 30 days are automatically deleted to save disk space. This happens each time you create a new backup.

---

## Production Verification

Before deploying to production, run the verification command:

```bash
php artisan production:verify
```

This checks:
- ✅ Environment configuration (APP_ENV, APP_DEBUG, APP_KEY)
- ✅ Database connection and tables
- ✅ File permissions on storage directories
- ✅ Security settings (CORS, Sanctum, rate limiting)
- ✅ Optimization (config cache, route cache, view cache)
- ✅ Backup system configuration

**Example Output:**
```
═══════════════════════════════════════════
  JMT Car Rental - Production Verification
═══════════════════════════════════════════

📋 Environment Configuration
────────────────────────────
  ✅ APP_ENV set to production
  ✅ APP_DEBUG disabled
  ✅ APP_KEY configured
  ✅ APP_URL configured: https://jmt-rental.com

💾 Database Configuration
────────────────────────────
  ✅ Database connection successful
  ✅ Using pgsql database
  ✅ Table 'users' exists
  ✅ Table 'vehicles' exists
  ✅ Table 'customers' exists
  ✅ Table 'bookings' exists
  ✅ Database contains 2 user(s)

═══════════════════════════════════════════
  Verification Summary
═══════════════════════════════════════════

✅ Passed: 25/28
⚠️  Warnings: 3

🎉 Production Readiness Score: 89/100 - READY
```

**Scoring:**
- **90-100:** Production ready ✅
- **70-89:** Needs attention ⚠️
- **<70:** Not ready ❌

---

## Testing Before Deployment

The application includes a comprehensive test suite:

```bash
# Run all tests
php artisan test

# Run specific test file
php artisan test tests/Feature/AuthTest.php

# Run with coverage
php artisan test --coverage

# Run tests in parallel (faster)
php artisan test --parallel
```

**Test Coverage:**
- ✅ Authentication (login, logout, rate limiting, disabled accounts)
- ✅ Booking conflicts (date validation, overlapping bookings, cancelled bookings)
- ✅ Authorization (role-based access control, multi-tenancy)
- ✅ Total: 20+ automated tests

**All tests must pass before deploying to production.**

---

## Deployment Commands Reference

### Essential Commands

```bash
# Install dependencies (production only, no dev packages)
composer install --optimize-autoloader --no-dev

# Generate application key
php artisan key:generate

# Run database migrations
php artisan migrate --force

# Cache configuration for performance
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Clear caches (if needed)
php artisan config:clear
php artisan route:clear
php artisan view:clear
php artisan cache:clear

# Verify production readiness
php artisan production:verify

# Create database backup
php artisan backup:database --compress

# Sync backup to remote storage
php artisan backup:sync-remote

# Run tests
php artisan test
```

### File Permissions

```bash
# Set correct ownership (web server user)
chown -R www-data:www-data /path/to/app

# Set directory permissions
find /path/to/app -type d -exec chmod 755 {} \;

# Set file permissions
find /path/to/app -type f -exec chmod 644 {} \;

# Storage and cache must be writable
chmod -R 775 storage bootstrap/cache
```

---

## Emergency Procedures

### Database Restore

If the database is corrupted or data is lost:

```bash
# 1. Check available backups
ls -lh storage/app/backups/

# 2. Restore from most recent backup
php artisan backup:restore backup-YYYYMMDD-HHMMSS.sql

# 3. Verify data integrity
php artisan tinker
>>> DB::table('users')->count();
>>> DB::table('bookings')->count();

# 4. Clear all caches
php artisan optimize:clear
```

### Application Down for Maintenance

```bash
# Put application in maintenance mode
php artisan down --secret="1630542a-246b-4b66-afa1-dd72a4c43515"

# You can still access with:
# https://your-domain.com/1630542a-246b-4b66-afa1-dd72a4c43515

# Bring application back online
php artisan up
```

### Rolling Back Changes

If a deployment causes issues:

```bash
# 1. Switch to previous code version (git)
git checkout previous-commit-hash

# 2. Restore from pre-deployment backup
php artisan backup:restore backup-before-deployment.sql

# 3. Clear caches
php artisan optimize:clear

# 4. Run migrations if needed
php artisan migrate --force
```

---

## Monitoring & Health Checks

### Health Check Endpoint

The application provides a health check endpoint:

```bash
curl https://your-domain.com/up
```

Expected response: `200 OK`

### Monitor These Metrics

**Application:**
- Response time (<500ms)
- Error rate (<1%)
- Failed login attempts (rate limiting effectiveness)

**Database:**
- Connection pool usage
- Slow query log
- Database size growth

**Server:**
- CPU usage (<70%)
- Memory usage (<80%)
- Disk space (>20% free)

### Log Files

**Application logs:**
- Location: `storage/logs/laravel.log`
- Monitor for: `ERROR`, `CRITICAL`, `EMERGENCY`

**Web server logs:**
- Nginx: `/var/log/nginx/error.log`
- Apache: `/var/log/apache2/error.log`

**Database logs:**
- PostgreSQL: `/var/log/postgresql/postgresql-*.log`

---

## Performance Optimization

### Recommended Settings

**PHP (`php.ini`):**
```ini
memory_limit = 256M
upload_max_filesize = 10M
post_max_size = 10M
max_execution_time = 60
opcache.enable = 1
opcache.memory_consumption = 128
opcache.revalidate_freq = 60
```

**Nginx:**
```nginx
client_max_body_size 10M;
fastcgi_buffers 16 16k;
fastcgi_buffer_size 32k;
```

### Database Optimization

```sql
-- PostgreSQL: Analyze tables regularly
ANALYZE users;
ANALYZE vehicles;
ANALYZE customers;
ANALYZE bookings;

-- Vacuum to reclaim space
VACUUM ANALYZE;

-- Check index usage
SELECT schemaname, tablename, indexname
FROM pg_indexes
WHERE schemaname = 'public';
```

---

## Security Checklist

Before going live, verify:

- [ ] `APP_DEBUG=false` in production `.env`
- [ ] `APP_ENV=production` in production `.env`
- [ ] Strong `APP_KEY` generated
- [ ] Database credentials secure and unique
- [ ] CORS configured for production domain only
- [ ] Rate limiting enabled and tested
- [ ] SSL/HTTPS certificate installed
- [ ] Firewall configured (allow only 80, 443, 22)
- [ ] SSH key-based authentication (disable password auth)
- [ ] Server software up to date
- [ ] Backups automated and tested
- [ ] Monitoring and alerting configured
- [ ] `.env` file not in git repository
- [ ] `.env` file not web-accessible
- [ ] `storage/` directory not web-accessible
- [ ] File upload validation implemented
- [ ] SQL injection protection (using Eloquent/Query Builder)
- [ ] XSS protection (input sanitization implemented)
- [ ] CSRF protection (Laravel default)

---

## Support & Troubleshooting

### Common Issues

**Issue:** "SQLSTATE[HY000] [2002] Connection refused"
- **Solution:** Check database is running, verify credentials in `.env`

**Issue:** "The stream or file could not be opened"
- **Solution:** Fix storage permissions: `chmod -R 775 storage bootstrap/cache`

**Issue:** "No application encryption key has been specified"
- **Solution:** Run `php artisan key:generate`

**Issue:** 500 error after deployment
- **Solution:** Check `storage/logs/laravel.log`, clear caches: `php artisan optimize:clear`

**Issue:** Rate limiting not working
- **Solution:** Clear config cache: `php artisan config:clear`

**Issue:** "Class not found" after deployment
- **Solution:** Regenerate autoload: `composer dump-autoload`

### Getting Help

1. Check application logs: `tail -f storage/logs/laravel.log`
2. Check web server logs
3. Run production verification: `php artisan production:verify`
4. Check Laravel documentation: https://laravel.com/docs
5. Review this documentation

---

**Document Version:** 2.0  
**Last Updated:** 2026-11-30  
**Application Version:** 1.0.0
