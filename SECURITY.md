# JMT Car Rental - Security Guide

## Table of Contents
1. [Security Overview](#security-overview)
2. [Authentication & Authorization](#authentication--authorization)
3. [Rate Limiting](#rate-limiting)
4. [Input Validation & Sanitization](#input-validation--sanitization)
5. [Security Headers](#security-headers)
6. [Database Security](#database-security)
7. [Secrets Management](#secrets-management)
8. [Security Monitoring](#security-monitoring)
9. [Incident Response](#incident-response)
10. [Security Checklist](#security-checklist)

---

## Security Overview

### Security Architecture
- **Authentication**: Laravel Sanctum with Bearer tokens
- **Authorization**: Role-based access control (Super Admin, Admin)
- **Rate Limiting**: IP and user-based throttling
- **Input Sanitization**: XSS prevention via strip_tags
- **Database**: PostgreSQL with parameterized queries (Eloquent ORM)
- **Encryption**: HTTPS/TLS for all traffic

### Security Principles
1. **Defense in Depth**: Multiple layers of security
2. **Least Privilege**: Users have minimum necessary permissions
3. **Fail Securely**: Errors don't expose sensitive information
4. **Audit Trail**: All security events are logged
5. **Regular Updates**: Dependencies kept current

---

## Authentication & Authorization

### Token-Based Authentication

**How It Works:**
1. User submits email/password to `/api/login`
2. Server validates credentials
3. Server generates Sanctum bearer token
4. Client stores token in localStorage
5. Client includes token in Authorization header for API requests

**Token Configuration:**
- **Expiration**: 24 hours (configurable via `SANCTUM_TOKEN_EXPIRATION`)
- **Storage**: Client-side in localStorage
- **Format**: Bearer token
- **Revocation**: Automatic on logout, manual via admin panel

**Security Features:**
- Tokens automatically deleted on logout
- Failed login attempts are logged
- Disabled accounts cannot authenticate
- Rate limiting prevents brute-force attacks

### Role-Based Access Control

**Roles:**
1. **Super Admin**
   - Can see all data across all users
   - Can manage users (create, edit, delete, toggle status)
   - Full system access

2. **Admin**
   - Can only see their own data (vehicles, customers, bookings)
   - Cannot manage users
   - Limited to their own tenant data

**Authorization Checks:**
Every controller method checks:
```php
if (!$request->user()->isSuperAdmin() && $resource->user_id !== $request->user()->id) {
    return response()->json(['message' => 'Unauthorized'], 403);
}
```

**Logged Events:**
- Unauthorized access attempts
- Role changes
- User status changes (enable/disable)

---

## Rate Limiting

### Configured Limits

| Endpoint | Limit | Period | Scope |
|----------|-------|--------|-------|
| `/api/login` | 5 requests | 1 minute | Per IP |
| `/api/login` | 10 requests | 1 minute | Per email |
| API (authenticated) | 100 requests | 1 minute | Per user |
| API (unauthenticated) | 20 requests | 1 minute | Per IP |
| Resource creation | 30 requests | 1 minute | Per user |
| Admin operations | 30 requests | 1 minute | Per user |

### How Rate Limiting Works

**1. Login Endpoint** (`throttle:login`)
```php
// Configured in AppServiceProvider
RateLimiter::for('login', function (Request $request) {
    return [
        Limit::perMinute(5)->by($request->ip()),           // IP-based
        Limit::perMinute(10)->by($request->input('email')), // Email-based
    ];
});
```

**Protection Against:**
- Brute-force password attacks
- Account enumeration
- Distributed attacks (email-based limit)

**2. Global API Rate Limiting** (`throttle:api`)
```php
RateLimiter::for('api', function (Request $request) {
    return $request->user()
        ? Limit::perMinute(100)->by($request->user()->id)  // Authenticated
        : Limit::perMinute(20)->by($request->ip());        // Anonymous
});
```

**Protection Against:**
- API abuse
- Resource exhaustion
- Data scraping

**3. Resource Creation** (`throttle:create`)
- 30 requests per minute per user
- Applied to booking creation

**Protection Against:**
- Spam booking creation
- Database overload

**4. Admin Operations** (`throttle:admin`)
- 30 requests per minute per user
- Applied to user management endpoints

**Protection Against:**
- Automated user manipulation
- Privilege escalation attempts

### Response When Rate Limited

**HTTP Status**: 429 Too Many Requests

**Headers**:
```
Retry-After: 60
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
```

**Response Body**:
```json
{
    "message": "Too Many Attempts."
}
```

### Testing Rate Limits

```bash
# Test login rate limit
for i in {1..10}; do
  curl -X POST http://localhost:8000/api/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}' \
    -w "\nStatus: %{http_code}\n"
done
# Expected: 200 → 200 → 200 → 200 → 200 → 429 → 429...
```

---

## Input Validation & Sanitization

### XSS Prevention

**All text inputs are sanitized:**
```php
protected function prepareForValidation()
{
    if ($this->has('notes')) {
        $this->merge([
            'notes' => strip_tags($this->notes),
        ]);
    }
}
```

**Protected Fields:**
- Vehicle: `name`, `notes`
- Customer: `name`, `notes`
- Booking: `destination`, `notes`

**Additional Protection:**
- Laravel escapes output by default in Blade templates
- React escapes by default in JSX
- JSON API responses have Content-Type: application/json

### SQL Injection Prevention

**Protection Mechanisms:**
1. **Eloquent ORM**: All queries use parameter binding
2. **No Raw Queries**: No `DB::raw()` or `DB::select()` with user input
3. **Request Validation**: Input validated before database queries

**Example Safe Query:**
```php
// SAFE: Eloquent automatically parameterizes
Booking::where('vehicle_id', $vehicleId)
    ->where('status', 'scheduled')
    ->get();

// SAFE: Query builder with parameter binding
DB::table('bookings')
    ->where('vehicle_id', '=', $vehicleId)
    ->get();
```

### Mass Assignment Protection

**All models define `$fillable` arrays:**
```php
protected $fillable = [
    'user_id',
    'name',
    'plate_number',
    'status',
    'notes',
    'odometer',
];
```

**What This Prevents:**
- Cannot set arbitrary model attributes
- Cannot modify `id`, `created_at`, `updated_at`
- Cannot escalate privileges by setting `role`

---

## Security Headers

### Configured Headers (Nginx)

```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "no-referrer-when-downgrade" always;
```

**What They Do:**

| Header | Purpose | Protection |
|--------|---------|------------|
| `X-Frame-Options: SAMEORIGIN` | Prevents clickjacking | Only allows framing from same origin |
| `X-Content-Type-Options: nosniff` | Prevents MIME sniffing | Forces browser to respect Content-Type |
| `X-XSS-Protection: 1; mode=block` | XSS filter | Blocks page if XSS detected |
| `Referrer-Policy` | Controls referrer info | Limits info sent to external sites |

### Recommended Additional Headers

Add to Nginx configuration:
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
```

---

## Database Security

### Connection Security

**Configuration:**
```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1  # Localhost only, not exposed to internet
DB_PORT=5432
DB_DATABASE=jmt_car_rental
DB_USERNAME=jmt_app  # Dedicated app user, not postgres superuser
DB_PASSWORD=STRONG_PASSWORD_HERE
```

**Security Measures:**
1. **Dedicated User**: Application uses non-superuser account
2. **Limited Permissions**: User only has access to application database
3. **Local-Only Access**: Database not exposed to public internet
4. **Strong Password**: Minimum 20 characters, mixed case, numbers, symbols

### Database Hardening

**PostgreSQL Configuration (`postgresql.conf`):**
```conf
# Only listen on localhost
listen_addresses = 'localhost'

# SSL required for all connections
ssl = on

# Log all connections
log_connections = on
log_disconnections = on

# Log slow queries (adjust as needed)
log_min_duration_statement = 1000
```

**Access Control (`pg_hba.conf`):**
```conf
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   jmt_car_rental  jmt_app                                 md5
host    jmt_car_rental  jmt_app         127.0.0.1/32            md5
```

### Backup Security

**Encrypted Backups:**
```bash
# Backup with encryption
pg_dump jmt_car_rental | \
  gzip | \
  gpg --symmetric --cipher-algo AES256 > backup_$(date +%Y%m%d).sql.gz.gpg

# Restore
gpg --decrypt backup_YYYYMMDD.sql.gz.gpg | gunzip | psql jmt_car_rental
```

---

## Secrets Management

### Environment Variables

**NEVER commit these to version control:**
- `.env` files
- Database passwords
- API keys
- Encryption keys
- Email passwords

**Proper Storage:**

1. **Development**: `.env` file (in `.gitignore`)
2. **Production**: Environment variables or secrets manager
3. **CI/CD**: Encrypted secrets (GitHub Secrets, GitLab CI/CD Variables)

### Secrets Checklist

- [ ] `.env` files in `.gitignore`
- [ ] `.env.example` has no actual secrets
- [ ] `APP_KEY` generated uniquely per environment
- [ ] Database passwords are strong (20+ characters)
- [ ] Email passwords not reused elsewhere
- [ ] No secrets in code comments
- [ ] No secrets in git history

### Rotating Secrets

**When to Rotate:**
- Suspected compromise
- Employee departure
- Regular schedule (quarterly)
- After security incident

**How to Rotate:**

1. **Database Password:**
   ```sql
   ALTER USER jmt_app WITH PASSWORD 'new_password';
   ```
   Update `.env`, restart application

2. **APP_KEY:**
   ```bash
   php artisan key:generate --force
   ```
   ⚠️ Warning: This invalidates existing encrypted data

3. **Sanctum Tokens:**
   ```php
   // Revoke all tokens
   DB::table('personal_access_tokens')->delete();
   ```
   All users must re-login

---

## Security Monitoring

### Logged Security Events

**Authentication:**
- ✅ Failed login attempts (email, IP)
- ✅ Successful logins (user ID, IP)
- ✅ Logout events
- ✅ Disabled account access attempts

**Authorization:**
- ✅ Unauthorized resource access attempts
- ✅ Booking conflicts during creation
- ✅ User management operations (create, delete, toggle)

**Application:**
- ✅ Booking creation/updates
- ✅ Failed operations (errors)

### Log Files

**Locations:**
- Application: `/var/www/jmt-car-rental/backend/storage/logs/laravel.log`
- Nginx Access: `/var/log/nginx/access.log`
- Nginx Error: `/var/log/nginx/error.log`
- PostgreSQL: `/var/log/postgresql/postgresql-14-main.log`

### Monitoring Failed Logins

```bash
# View failed login attempts
grep "Failed login attempt" /var/www/jmt-car-rental/backend/storage/logs/laravel.log

# Count failed attempts by IP
grep "Failed login attempt" laravel.log | \
  grep -oP 'ip":\s*"\K[^"]+' | \
  sort | uniq -c | sort -rn

# Alert if > 50 failed attempts in last hour
FAILED_COUNT=$(grep "Failed login attempt" laravel.log | \
  grep "$(date +%Y-%m-%d)" | wc -l)

if [ $FAILED_COUNT -gt 50 ]; then
    echo "ALERT: $FAILED_COUNT failed login attempts detected"
fi
```

### Monitoring Unauthorized Access

```bash
# View unauthorized access attempts
grep "Unauthorized" /var/www/jmt-car-rental/backend/storage/logs/laravel.log | tail -20
```

### Setting Up Alerts

**Using Email Alerts (Simple):**
```bash
# Create alert script
sudo nano /usr/local/bin/security-alerts.sh
```

```bash
#!/bin/bash
LOG_FILE="/var/www/jmt-car-rental/backend/storage/logs/laravel.log"
ALERT_EMAIL="admin@your-domain.com"
THRESHOLD=100

# Count failed logins in last hour
FAILED=$(grep "Failed login attempt" $LOG_FILE | \
  grep "$(date +%Y-%m-%d\ %H):" | wc -l)

if [ $FAILED -gt $THRESHOLD ]; then
    echo "SECURITY ALERT: $FAILED failed login attempts in the last hour" | \
      mail -s "JMT Car Rental Security Alert" $ALERT_EMAIL
fi
```

**Schedule hourly checks:**
```bash
sudo crontab -e
# Add:
0 * * * * /usr/local/bin/security-alerts.sh
```

---

## Incident Response

### If Breach Suspected

**Immediate Actions:**

1. **Isolate**
   ```bash
   # Take application offline
   sudo systemctl stop nginx
   ```

2. **Revoke All Tokens**
   ```php
   php artisan tinker
   >>> DB::table('personal_access_tokens')->delete();
   ```

3. **Review Logs**
   ```bash
   # Check for suspicious activity
   grep -E "Unauthorized|Failed login" storage/logs/laravel.log > incident_$(date +%Y%m%d).log
   ```

4. **Change Passwords**
   - Database password
   - Admin user passwords
   - Email passwords
   - Any API keys

5. **Restore from Backup (if needed)**
   ```bash
   # Restore to last known good state
   gunzip < /var/backups/jmt-car-rental/db_backup_TIMESTAMP.sql.gz | \
     psql -U jmt_app jmt_car_rental
   ```

6. **Document**
   - What happened
   - When it was detected
   - What data was accessed
   - Actions taken

### Post-Incident

- [ ] Identify vulnerability
- [ ] Patch vulnerability
- [ ] Review all code changes since last good state
- [ ] Run security audit
- [ ] Update incident response procedures
- [ ] Notify affected users (if required)

---

## Security Checklist

### Before Deployment

**Configuration:**
- [ ] `APP_DEBUG=false` in production
- [ ] `APP_ENV=production`
- [ ] Strong `APP_KEY` generated
- [ ] PostgreSQL configured (not SQLite)
- [ ] Strong database password (20+ characters)
- [ ] CORS limited to production domains only
- [ ] Rate limiting configured and tested
- [ ] Token expiration set to 24 hours
- [ ] SSL/HTTPS certificate installed

**Code:**
- [ ] No hardcoded credentials
- [ ] Default admin passwords changed
- [ ] Input sanitization implemented
- [ ] Error handling in all controllers
- [ ] Database transactions for critical operations
- [ ] Authorization checks on all endpoints
- [ ] Security events logged

**Infrastructure:**
- [ ] Firewall configured (only ports 80, 443, 22 open)
- [ ] SSH key-based auth (password auth disabled)
- [ ] Database not exposed to internet
- [ ] Fail2ban installed and configured
- [ ] Regular security updates scheduled
- [ ] Backups configured and tested

### Regular Security Audits

**Weekly:**
- [ ] Review failed login attempts
- [ ] Check for unusual access patterns
- [ ] Monitor disk space and resource usage
- [ ] Review error logs

**Monthly:**
- [ ] Update dependencies
- [ ] Review user accounts (remove unused)
- [ ] Test backup restoration
- [ ] Review rate limit effectiveness
- [ ] Check SSL certificate expiration

**Quarterly:**
- [ ] Full security audit
- [ ] Penetration testing (if applicable)
- [ ] Review and update incident response plan
- [ ] Rotate sensitive passwords
- [ ] Review access logs for anomalies

---

## Security Best Practices

### For Developers

1. **Never commit secrets** to version control
2. **Always validate and sanitize** user input
3. **Use parameterized queries** (never string concatenation)
4. **Implement proper error handling** (don't expose stack traces)
5. **Log security events** for audit trail
6. **Keep dependencies updated** (run `composer update` regularly)
7. **Review code** for security issues before merging
8. **Test authorization** for all endpoints

### For Administrators

1. **Use strong passwords** (20+ characters)
2. **Enable 2FA** where possible
3. **Limit user permissions** to minimum necessary
4. **Monitor logs** regularly
5. **Keep backups** off-site and encrypted
6. **Test restores** regularly
7. **Update systems** promptly
8. **Review user accounts** quarterly

### For Users

1. **Use strong, unique passwords**
2. **Don't share credentials**
3. **Log out after use**
4. **Report suspicious activity**
5. **Keep browser updated**

---

## Security Contacts

**Reporting Security Issues:**
- Email: security@your-domain.com
- Do NOT create public GitHub issues for security vulnerabilities

**Security Team:**
- Security Lead: [Name/Email]
- System Administrator: [Name/Email]
- Database Administrator: [Name/Email]

---

**Last Updated:** [Date]
**Version:** 1.0
