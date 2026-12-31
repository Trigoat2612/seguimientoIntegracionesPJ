CREATE TABLE IF NOT EXISTS public.integration_specialty_matrix (
source_id text PRIMARY KEY CHECK (source_id ~ '^INT-[0-9]{3}$'),
integration_name text NOT NULL,
civil text NOT NULL,
familia text NOT NULL,
cjg text NOT NULL,
source_civil text NOT NULL DEFAULT '',
source_familia text NOT NULL DEFAULT '',
source_cjg text NOT NULL DEFAULT '',
statistics_opinion text NOT NULL DEFAULT '',
observations text NOT NULL DEFAULT '',
source_revision text NOT NULL,
updated_at timestamptz NOT NULL DEFAULT now()
);
