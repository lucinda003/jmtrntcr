<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class SyncBackupRemote extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'backup:sync-remote 
                            {filename? : Specific backup file to sync (optional, syncs all if omitted)}
                            {--method=rsync : Transfer method: rsync or scp}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Sync backup files to remote storage via rsync or scp';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Check if remote backup is configured
        $remoteHost = env('BACKUP_REMOTE_HOST');
        $remoteUser = env('BACKUP_REMOTE_USER');
        $remotePath = env('BACKUP_REMOTE_PATH');
        $sshKey = env('BACKUP_SSH_KEY_PATH');

        if (!$remoteHost || !$remoteUser || !$remotePath) {
            $this->error('❌ Remote backup not configured.');
            $this->info("\nPlease add these to your .env file:");
            $this->info('BACKUP_REMOTE_HOST=your-remote-server.com');
            $this->info('BACKUP_REMOTE_USER=your-username');
            $this->info('BACKUP_REMOTE_PATH=/path/to/remote/backups');
            $this->info('BACKUP_SSH_KEY_PATH=/path/to/ssh/key (optional)');
            return 1;
        }

        $backupPath = storage_path("app/backups");
        $filename = $this->argument('filename');
        $method = $this->option('method');

        // If specific file provided, sync only that file
        if ($filename) {
            $fullPath = "{$backupPath}/{$filename}";
            if (!file_exists($fullPath)) {
                $this->error("❌ Backup file not found: {$filename}");
                return 1;
            }
            $filesToSync = [$fullPath];
        } else {
            // Sync all backup files
            $filesToSync = glob("{$backupPath}/backup-*.sql*");
            if (empty($filesToSync)) {
                $this->warn('No backup files found to sync.');
                return 0;
            }
        }

        $this->info('Starting remote sync...');
        $this->info("Method: {$method}");
        $this->info("Remote: {$remoteUser}@{$remoteHost}:{$remotePath}");

        $successCount = 0;
        $failCount = 0;

        foreach ($filesToSync as $file) {
            $filename = basename($file);
            $this->info("Syncing: {$filename}");

            try {
                if ($method === 'rsync') {
                    $this->syncWithRsync($file, $remoteUser, $remoteHost, $remotePath, $sshKey);
                } else {
                    $this->syncWithScp($file, $remoteUser, $remoteHost, $remotePath, $sshKey);
                }

                $this->info("  ✅ Synced successfully");
                $successCount++;

                // Log success
                \Log::info('Backup synced to remote', [
                    'filename' => $filename,
                    'remote' => "{$remoteUser}@{$remoteHost}:{$remotePath}",
                ]);
            } catch (\Exception $e) {
                $this->error("  ❌ Failed: " . $e->getMessage());
                $failCount++;

                \Log::error('Failed to sync backup to remote', [
                    'filename' => $filename,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $this->info("\n✅ Sync complete!");
        $this->info("Successfully synced: {$successCount}");
        if ($failCount > 0) {
            $this->warn("Failed: {$failCount}");
        }

        return $failCount > 0 ? 1 : 0;
    }

    /**
     * Sync using rsync
     */
    private function syncWithRsync($file, $user, $host, $remotePath, $sshKey = null)
    {
        $sshOptions = $sshKey ? "-e 'ssh -i {$sshKey}'" : '';
        
        $command = sprintf(
            'rsync -avz --progress %s %s %s@%s:%s/',
            $sshOptions,
            escapeshellarg($file),
            escapeshellarg($user),
            escapeshellarg($host),
            escapeshellarg($remotePath)
        );

        exec($command, $output, $returnCode);

        if ($returnCode !== 0) {
            throw new \Exception("rsync failed with return code {$returnCode}");
        }
    }

    /**
     * Sync using scp
     */
    private function syncWithScp($file, $user, $host, $remotePath, $sshKey = null)
    {
        $sshOptions = $sshKey ? "-i {$sshKey}" : '';
        
        $command = sprintf(
            'scp %s %s %s@%s:%s/',
            $sshOptions,
            escapeshellarg($file),
            escapeshellarg($user),
            escapeshellarg($host),
            escapeshellarg($remotePath)
        );

        exec($command, $output, $returnCode);

        if ($returnCode !== 0) {
            throw new \Exception("scp failed with return code {$returnCode}");
        }
    }
}
