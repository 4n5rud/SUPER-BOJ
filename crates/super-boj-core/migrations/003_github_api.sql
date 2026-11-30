ALTER TABLE sync_jobs ADD COLUMN api_parent TEXT;
ALTER TABLE repositories ADD COLUMN github_api INTEGER NOT NULL DEFAULT 0 CHECK(github_api IN (0, 1));
