CREATE TABLE IF NOT EXISTS schachburg_families (
 family_id text PRIMARY KEY,
 revision integer NOT NULL,
 state jsonb NOT NULL
);
