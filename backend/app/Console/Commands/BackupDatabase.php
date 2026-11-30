<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class BackupDatabase extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'backup:database {--compress : Compress the backup with gzip}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create a database backup';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting database backup...');

        $timestamp = now()->format('Ymd-His');
        $filename = "backup-{$timestamp}.sql";
        $backupPath = storage_path("app/backups");
        
        // Create backups directory if it doesn't exist
        if (!is_dir($backupPath)) {
            mkdir($backupPath, 0755, true);
        }

        $fullPath = "{$backupPath}/{$filename}";

        // Get database configuration
        $dbConnection = config('database.default');
        $dbConfig = config("database.connections.{$dbConnection}");

        try {
            if ($dbConnection === 'pgsql') {
                $this->backupPostgreSQL($dbConfig, $fullPath);
            } elseif ($dbConnection === 'mysql') {
                $this->backupMySQL($dbConfig, $fullPath);
            } elseif ($dbConnection === 'sqlite') {
                $this->backupSQLite($dbConfig, $fullPath);
            } else {
                $this->error("Unsupported database connection: {$dbConnection}");
                return 1;
            }

            // Compress if requested
            if ($this->option('compress')) {
                $this->info('Compressing backup...');
                exec("gzip {$fullPath}");
                $fullPath .= '.gz';
                $filename .= '.gz';
            }

            // Verify backup file exists and has content
            if (file_exists($fullPath) && filesize($fullPath) > 0) {
                $size = round(filesize($fullPath) / 1024 / 1024, 2);
                $this->info("✅ Backup created successfully!");
                $this->info("📁 File: {$filename}");
                $this->info("📊 Size: {$size} MB");
                $this->info("📍 Location: {$fullPath}");

                // Clean up old backups (keep last 30 days)
                $this->cleanupOldBackups($backupPath);

                // Log success
                \Log::info('Database backup created', [
                    'filename' => $filename,
                    'size' => $size,
                    'path' => $fullPath,
                ]);

                return 0;
            } else {
                $this->error('❌ Backup file was not created or is empty');
                \Log::error('Database backup failed - file not created or empty');
                return 1;
            }
        } catch (\Exception $e) {
            $this->error('❌ Backup failed: ' . $e->getMessage());
            \Log::error('Database backup failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return 1;
        }
    }

    /**
     * Backup PostgreSQL database
     */
    private function backupPostgreSQL($config, $fullPath)
    {
        $host = $config['host'];
        $port = $config['port'];
        $database = $config['database'];
        $username = $config['username'];
        $password = $config['password'];

        // Set password environment variable
        putenv("PGPASSWORD={$password}");

        $command = sprintf(
            'pg_dump -h %s -p %s -U %s -d %s -F c -b -v -f %s',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($database),
            escapeshellarg($fullPath)
        );

        exec($command, $output, $returnCode);

        if ($returnCode !== 0) {
            throw new \Exception("pg_dump failed with return code {$returnCode}");
        }

        // Clear password from environment
        putenv("PGPASSWORD");
    }

    /**
     * Backup MySQL database
     */
    private function backupMySQL($config, $fullPath)
    {
        $host = $config['host'];
        $port = $config['port'];
        $database = $config['database'];
        $username = $config['username'];
        $password = $config['password'];

        $command = sprintf(
            'mysqldump -h %s -P %s -u %s -p%s %s > %s',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($password),
            escapeshellarg($database),
            escapeshellarg($fullPath)
        );

        exec($command, $output, $returnCode);

        if ($returnCode !== 0) {
            throw new \Exception("mysqldump failed with return code {$returnCode}");
        }
    }

    /**
     * Backup SQLite database
     */
    private function backupSQLite($config, $fullPath)
    {
        $dbPath = $config['database'];
        
        if (!file_exists($dbPath)) {
            throw new \Exception("SQLite database file not found: {$dbPath}");
        }

        // Simply copy the SQLite file
        copy($dbPath, $fullPath);
    }

    /**
     * Clean up backups older than 30 days
     */
    private function cleanupOldBackups($backupPath)
    {
        $this->info('Cleaning up old backups (keeping last 30 days)...');
        
        $files = glob("{$backupPath}/backup-*.sql*");
        $deleted = 0;
        $thirtyDaysAgo = now()->subDays(30)->timestamp;

        foreach ($files as $file) {
            if (filemtime($file) < $thirtyDaysAgo) {
                unlink($file);
                $deleted++;
            }
        }

        if ($deleted > 0) {
            $this->info("🗑️  Deleted {$deleted} old backup(s)");
        }
    }
}
