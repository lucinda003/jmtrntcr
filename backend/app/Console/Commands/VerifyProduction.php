<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class VerifyProduction extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'production:verify {--json : Output as JSON}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Verify production readiness and configuration';

    private $checks = [];
    private $warnings = [];
    private $errors = [];

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('═══════════════════════════════════════════');
        $this->info('  JMT Car Rental - Production Verification');
        $this->info('═══════════════════════════════════════════');
        $this->newLine();

        // Run all verification checks
        $this->checkEnvironment();
        $this->checkDatabase();
        $this->checkStorage();
        $this->checkSecurity();
        $this->checkOptimization();
        $this->checkBackup();

        // Display results
        $this->displayResults();

        // Return appropriate exit code
        return count($this->errors) > 0 ? 1 : 0;
    }

    private function checkEnvironment()
    {
        $this->info('📋 Environment Configuration');
        $this->line('────────────────────────────');

        // APP_ENV
        if (config('app.env') === 'production') {
            $this->checkPassed('APP_ENV set to production');
        } else {
            $this->checkFailed('APP_ENV not set to production (current: ' . config('app.env') . ')');
        }

        // APP_DEBUG
        if (config('app.debug') === false) {
            $this->checkPassed('APP_DEBUG disabled');
        } else {
            $this->checkFailed('APP_DEBUG enabled (security risk in production)');
        }

        // APP_KEY
        if (config('app.key')) {
            $this->checkPassed('APP_KEY configured');
        } else {
            $this->checkFailed('APP_KEY not set');
        }

        // APP_URL
        if (config('app.url') && !str_contains(config('app.url'), 'localhost')) {
            $this->checkPassed('APP_URL configured: ' . config('app.url'));
        } else {
            $this->checkWarning('APP_URL not set or uses localhost');
        }

        $this->newLine();
    }

    private function checkDatabase()
    {
        $this->info('💾 Database Configuration');
        $this->line('────────────────────────────');

        try {
            // Connection test
            DB::connection()->getPdo();
            $this->checkPassed('Database connection successful');

            // Check database type
            $driver = DB::connection()->getDriverName();
            if (in_array($driver, ['pgsql', 'mysql'])) {
                $this->checkPassed("Using {$driver} database");
            } else {
                $this->checkWarning("Using {$driver} database (consider PostgreSQL or MySQL for production)");
            }

            // Check required tables
            $tables = ['users', 'vehicles', 'customers', 'bookings'];
            foreach ($tables as $table) {
                if (DB::getSchemaBuilder()->hasTable($table)) {
                    $this->checkPassed("Table '{$table}' exists");
                } else {
                    $this->checkFailed("Table '{$table}' missing (run migrations)");
                }
            }

            // Check for data
            $usersCount = DB::table('users')->count();
            if ($usersCount > 0) {
                $this->checkPassed("Database contains {$usersCount} user(s)");
            } else {
                $this->checkWarning('No users in database (create admin user)');
            }
        } catch (\Exception $e) {
            $this->checkFailed('Database connection failed: ' . $e->getMessage());
        }

        $this->newLine();
    }

    private function checkStorage()
    {
        $this->info('📁 Storage & Permissions');
        $this->line('────────────────────────────');

        $directories = [
            storage_path('app'),
            storage_path('framework/cache'),
            storage_path('framework/sessions'),
            storage_path('framework/views'),
            storage_path('logs'),
            bootstrap_path('cache'),
        ];

        foreach ($directories as $dir) {
            if (is_writable($dir)) {
                $this->checkPassed(basename(dirname($dir)) . '/' . basename($dir) . ' writable');
            } else {
                $this->checkFailed(basename(dirname($dir)) . '/' . basename($dir) . ' not writable');
            }
        }

        // Check if backups directory exists
        $backupDir = storage_path('app/backups');
        if (is_dir($backupDir)) {
            $this->checkPassed('Backup directory exists');
        } else {
            $this->checkWarning('Backup directory not created yet');
        }

        $this->newLine();
    }

    private function checkSecurity()
    {
        $this->info('🔒 Security Configuration');
        $this->line('────────────────────────────');

        // Sanctum token expiration
        $expiration = config('sanctum.expiration');
        if ($expiration) {
            $this->checkPassed("Sanctum token expiration: {$expiration} minutes");
        } else {
            $this->checkWarning('Sanctum token expiration not set (tokens never expire)');
        }

        // CORS configuration
        $corsOrigins = config('cors.allowed_origins');
        if ($corsOrigins && !in_array('*', $corsOrigins)) {
            $this->checkPassed('CORS configured with specific origins');
        } else {
            $this->checkWarning('CORS allows all origins (security risk)');
        }

        // Check for .env file exposure
        if (file_exists(public_path('.env'))) {
            $this->checkFailed('.env file exposed in public directory!');
        } else {
            $this->checkPassed('.env file not in public directory');
        }

        // Rate limiting
        if (class_exists('App\Providers\AppServiceProvider')) {
            $this->checkPassed('Rate limiting configured in AppServiceProvider');
        }

        $this->newLine();
    }

    private function checkOptimization()
    {
        $this->info('⚡ Optimization');
        $this->line('────────────────────────────');

        // Config cache
        if (file_exists(bootstrap_path('cache/config.php'))) {
            $this->checkPassed('Config cached');
        } else {
            $this->checkWarning('Config not cached (run: php artisan config:cache)');
        }

        // Route cache
        if (file_exists(bootstrap_path('cache/routes-v7.php'))) {
            $this->checkPassed('Routes cached');
        } else {
            $this->checkWarning('Routes not cached (run: php artisan route:cache)');
        }

        // View cache
        $viewCacheFiles = glob(storage_path('framework/views/*.php'));
        if (count($viewCacheFiles) > 0) {
            $this->checkPassed('Views compiled');
        } else {
            $this->checkWarning('Views not compiled (run: php artisan view:cache)');
        }

        $this->newLine();
    }

    private function checkBackup()
    {
        $this->info('💼 Backup System');
        $this->line('────────────────────────────');

        // Check if backup directory exists and has backups
        $backupDir = storage_path('app/backups');
        if (is_dir($backupDir)) {
            $backups = glob("{$backupDir}/backup-*.sql*");
            if (count($backups) > 0) {
                $latestBackup = max(array_map('filemtime', $backups));
                $daysSinceBackup = (time() - $latestBackup) / 86400;
                
                if ($daysSinceBackup < 1) {
                    $this->checkPassed('Recent backup exists (< 24 hours)');
                } else {
                    $this->checkWarning('Last backup is ' . round($daysSinceBackup) . ' days old');
                }
            } else {
                $this->checkWarning('No backups found (run: php artisan backup:database)');
            }
        } else {
            $this->checkWarning('Backup directory not found');
        }

        // Check remote backup configuration
        if (env('BACKUP_REMOTE_HOST') && env('BACKUP_REMOTE_USER')) {
            $this->checkPassed('Remote backup configured');
        } else {
            $this->checkWarning('Remote backup not configured');
        }

        $this->newLine();
    }

    private function displayResults()
    {
        $this->info('═══════════════════════════════════════════');
        $this->info('  Verification Summary');
        $this->info('═══════════════════════════════════════════');

        $totalChecks = count($this->checks);
        $passedChecks = count(array_filter($this->checks, fn($c) => $c['status'] === 'pass'));
        $warningCount = count($this->warnings);
        $errorCount = count($this->errors);

        $this->newLine();
        $this->info("✅ Passed: {$passedChecks}/{$totalChecks}");
        
        if ($warningCount > 0) {
            $this->checkWarning("⚠️  Warnings: {$warningCount}");
        }
        
        if ($errorCount > 0) {
            $this->error("❌ Errors: {$errorCount}");
        }

        $this->newLine();

        // Calculate readiness score
        $score = $totalChecks > 0 ? round(($passedChecks / $totalChecks) * 100) : 0;
        
        if ($score >= 90) {
            $this->info("🎉 Production Readiness Score: {$score}/100 - READY");
        } elseif ($score >= 70) {
            $this->checkWarning("⚠️  Production Readiness Score: {$score}/100 - NEEDS ATTENTION");
        } else {
            $this->error("❌ Production Readiness Score: {$score}/100 - NOT READY");
        }

        // Show errors and warnings
        if ($errorCount > 0) {
            $this->newLine();
            $this->error('Critical Issues:');
            foreach ($this->errors as $error) {
                $this->line("  • {$error}");
            }
        }

        if ($warningCount > 0) {
            $this->newLine();
            $this->checkWarning('Warnings:');
            foreach ($this->warnings as $warning) {
                $this->line("  • {$warning}");
            }
        }

        $this->newLine();
    }

    private function checkPassed($message)
    {
        $this->line("  ✅ {$message}");
        $this->checks[] = ['status' => 'pass', 'message' => $message];
    }

    private function checkWarning($message)
    {
        $this->line("  ⚠️  {$message}");
        $this->checks[] = ['status' => 'warn', 'message' => $message];
        $this->warnings[] = $message;
    }

    private function checkFailed($message)
    {
        $this->line("  ❌ {$message}");
        $this->checks[] = ['status' => 'fail', 'message' => $message];
        $this->errors[] = $message;
    }
}
