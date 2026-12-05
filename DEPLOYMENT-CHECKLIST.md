# Deployment Checklist

## Every time you deploy with database changes:

### 1. Local Development
- [ ] Make code changes
- [ ] Test locally
- [ ] Run migrations locally: `php artisan migrate`

### 2. Git Commit & Push
```bash
git add .
git commit -m "Your commit message"
git push
```

### 3. ⚠️ IMPORTANT: Update Production Database (Neon)

**Go to Neon Dashboard → SQL Editor**

#### Check what migrations need to run:
```sql
-- See latest migration files in your code
-- Check backend/database/migrations/ folder
-- Compare with:
SELECT migration FROM migrations ORDER BY id DESC LIMIT 10;
```

#### Run the SQL from the migration file:
Example:
```sql
-- If you added a new column
ALTER TABLE table_name ADD COLUMN column_name TYPE;

-- If you changed constraints
ALTER TABLE table_name DROP CONSTRAINT IF EXISTS constraint_name;
ALTER TABLE table_name ADD CONSTRAINT constraint_name CHECK (...);

-- ALWAYS record the migration
INSERT INTO migrations (migration, batch) 
VALUES ('YYYY_MM_DD_HHMMSS_migration_name', 
        (SELECT COALESCE(MAX(batch), 0) + 1 FROM migrations));
```

#### Verify success:
```sql
-- Check if changes applied
SELECT * FROM information_schema.columns 
WHERE table_name = 'your_table';

-- Check if migration recorded
SELECT * FROM migrations WHERE migration LIKE '%keyword%';
```

### 4. Wait for Auto-Deploy
- [ ] Vercel (Frontend) - Auto deploys from GitHub (~2 mins)
- [ ] Render (Backend) - Auto deploys from GitHub (~5 mins)

### 5. Test Production
- [ ] Open your production site
- [ ] Test new features
- [ ] Check browser console for errors
- [ ] Test on mobile

---

## Common Migrations:

### Add Column:
```sql
ALTER TABLE table_name ADD COLUMN column_name TYPE [NULL|NOT NULL] [DEFAULT value];
INSERT INTO migrations (migration, batch) VALUES ('migration_file_name', (SELECT MAX(batch) + 1 FROM migrations));
```

### Modify Constraint:
```sql
ALTER TABLE table_name DROP CONSTRAINT IF EXISTS constraint_name;
ALTER TABLE table_name ADD CONSTRAINT constraint_name CHECK (condition);
INSERT INTO migrations (migration, batch) VALUES ('migration_file_name', (SELECT MAX(batch) + 1 FROM migrations));
```

### Create Table:
```sql
CREATE TABLE table_name (
  id SERIAL PRIMARY KEY,
  column_name TYPE,
  created_at TIMESTAMP DEFAULT NOW()
);
INSERT INTO migrations (migration, batch) VALUES ('migration_file_name', (SELECT MAX(batch) + 1 FROM migrations));
```

---

## Quick Reference:

**Your Stack:**
- Frontend: Vercel (auto-deploy from GitHub)
- Backend: Render (auto-deploy from GitHub)
- Database: Neon (manual SQL updates)

**Database Connection:**
- Host: Check Neon dashboard
- Database: jmt_car_rental (or your DB name)
- Use Neon SQL Editor for migrations

---

## Troubleshooting:

**If migration fails:**
1. Check error message
2. Verify SQL syntax
3. Check if column/constraint already exists
4. Don't panic - failed migrations won't corrupt data

**If forgot to run migration:**
1. Features might not work
2. Check browser console for API errors
3. Run the missing migration SQL
4. Refresh the site

---

## 🔴 NEVER FORGET:
After `git push`, always check if there are **NEW MIGRATION FILES** in `backend/database/migrations/`

If yes → Run them manually in Neon SQL Editor!
