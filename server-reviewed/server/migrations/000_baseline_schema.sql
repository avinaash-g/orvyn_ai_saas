

CREATE TABLE IF NOT EXISTS creations (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    prompt TEXT NOT NULL,
    content TEXT NOT NULL,
    type TEXT NOT NULL,
    publish BOOLEAN NOT NULL DEFAULT false,
    likes TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Every read of this table filters by user_id (get-user-creations) or by
-- publish (get-published-creations) — neither had a supporting index.
CREATE INDEX IF NOT EXISTS creations_user_id_idx ON creations (user_id);
CREATE INDEX IF NOT EXISTS creations_publish_idx ON creations (publish) WHERE publish = true;
CREATE INDEX IF NOT EXISTS creations_created_at_idx ON creations (created_at DESC);


CREATE TABLE IF NOT EXISTS agent_runs (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    topic TEXT,
    result TEXT,
    error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS agent_runs_user_id_idx ON agent_runs (user_id);
CREATE INDEX IF NOT EXISTS agent_runs_status_idx ON agent_runs (status);


CREATE TABLE IF NOT EXISTS agent_steps (
    id BIGSERIAL PRIMARY KEY,
    run_id BIGINT NOT NULL REFERENCES agent_runs (id) ON DELETE CASCADE,
    step_name TEXT NOT NULL,
    input JSONB,
    output JSONB,
    reasoning TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS agent_steps_run_id_idx ON agent_steps (run_id);


CREATE TABLE IF NOT EXISTS job_matches (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    target_role TEXT NOT NULL,
    job_title TEXT,
    company TEXT,
    location TEXT,
    job_url TEXT,
    match_score INTEGER,
    matching_skills JSONB DEFAULT '[]',
    missing_skills JSONB DEFAULT '[]',
    tailored_resume_bullets TEXT,
    status TEXT DEFAULT 'Suggested',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS job_matches_user_id_idx ON job_matches (user_id);
CREATE INDEX IF NOT EXISTS job_matches_match_score_idx ON job_matches (match_score DESC);
