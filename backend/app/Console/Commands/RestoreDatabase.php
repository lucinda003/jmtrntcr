<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class RestoreDatabase extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'backup:restore {filename : The backup filename to restore}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Restore database from a backup file';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $filename = $this->argument('filename');
        $backupPath = storage_path("app/backups");
        $fullPath = "{$backupPath}/{$filename}";

        // Check if file exists
        if (!file_exists($fullPath)) {
            $this->error("❌ Backup file not found: {$filename}");
            $this->info("\nAvailable backups:");
            $this->listAvailableBackups($backupPath);
            return 1;
        }

        // Warning prompt
        $this->warn('⚠️  WARNING: This will restore the database from the backup.');
        $this->warn('⚠️  Current database data will be REPLACED!');
        
        if (!$this->confirm('Do you want to continue?')) {
            $this->info('Restore cancelled.');
            return 0;
        }

        // Create safety backup before restore
        $this->info('Creating safety backup before restore...');
        $this->call('backup:database');

        $this->info("\nRestoring database from: {$filename}");

        // Get database configuration
        $dbConnection = config('database.default');
        $dbConfig = config("database.connections.{$dbConnection}");

        try {
            // Decompress if needed
            if (str_ends_with($fullPath, '.gz')) {
                $this->info('Decompressing backup...');
                exec("gunzip -c {$fullPath} > {$fullPath}.tmp");
                $fullPath .= '.tmp';
            }

            if ($dbConnection === 'pgsql') {
                $this->restorePostgreSQL($dbConfig, $fullPath);
            } elseif ($dbConnection === 'mysql') {
                $this->restoreMySQL($dbConfig, $fullPath);
            } elseif ($dbConnection === 'sqlite') {
                $this->restoreSQLite($dbConfig, $fullPath);
            } else {
                $this->error("Unsupported database connection: {$dbConnection}");
                return 1;
            }

            // Clean up temporary decompressed file
            if (file_exists($fullPath) && str_ends_with($fullPath, '.tmp')) {
                unlink($fullPath);
            }

            $this->info('✅ Database restored successfully!');
            $this->info('🔄 Running migrations to ensure schema is up to date...');
            $this->call('migrate', ['--force' => true]);

            // Log success
            \Log::info('Database restored from backup', [
                'filename' => $filename,
            ]);

            return 0;
        } catch (\Exception $e) {
            $this->error('❌ Restore failed: ' . $e->getMessage());
            \Log::error('Database restore failed', [
                'filename' => $filename,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);
            return 1;
        }
    }

    /**
     * Restore PostgreSQL database
     */
    private function restorePostgreSQL($config, $fullPath)
    {
        $host = $config['host'];
        $port = $config['port'];
        $database = $config['database'];
        $username = $config['username'];
        $password = $config['password'];

        // Set password environment variable
        putenv("PGPASSWORD={$password}");

        // Drop and recreate database
        $this->info('Dropping and recreating database...');
        $dropCommand = sprintf(
            'psql -h %s -p %s -U %s -c "DROP DATABASE IF EXISTS %s"',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($database)
        );
        exec($dropCommand);

        $createCommand = sprintf(
            'psql -h %s -p %s -U %s -c "CREATE DATABASE %s"',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($database)
        );
        exec($createCommand);

        // Restore from backup
        $this->info('Restoring data...');
        $command = sprintf(
            'pg_restore -h %s -p %s -U %s -d %s -v %s',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($database),
            escapeshellarg($fullPath)
        );

        exec($command, $output, $returnCode);

        // Clear password from environment
        putenv("PGPASSWORD");

        if ($returnCode !== 0) {
            throw new \Exception("pg_restore failed with return code {$returnCode}");
        }
    }

    /**
     * Restore MySQL database
     */
    private function restoreMySQL($config, $fullPath)
    {
        $host = $config['host'];
        $port = $config['port'];
        $database = $config['database'];
        $username = $config['username'];
        $password = $config['password'];

        $command = sprintf(
            'mysql -h %s -P %s -u %s -p%s %s < %s',
            escapeshellarg($host),
            escapeshellarg($port),
            escapeshellarg($username),
            escapeshellarg($password),
            escapeshellarg($database),
            escapeshellarg($fullPath)
        );

        exec($command, $output, $returnCode);

        if ($returnCode !== 0) {
            throw new \Exception("mysql restore failed with return code {$returnCode}");
        }
    }

    /**
     * Restore SQLite database
     */
    private function restoreSQLite($config, $fullPath)
    {
        $dbPath = $config['database'];
        
        // Backup current database
        if (file_exists($dbPath)) {
            copy($dbPath, $dbPath . '.before-restore');
        }

        // Copy backup file to database location
        copy($fullPath, $dbPath);
    }

    /**
     * List available backup files
     */
    private function listAvailableBackups($backupPath)
    {
        $files = glob("{$backupPath}/backup-*.sql*");
        
        if (empty($files)) {
            $this->info('No backups found.');
            return;
        }

        foreach ($files as $file) {
            $filename = basename($file);
            $size = round(filesize($file) / 1024 / 1024, 2);
            $date = date('Y-m-d H:i:s', filemtime($file));
            $this->info("  - {$filename} ({$size} MB) - {$date}");
        }
    }
}
