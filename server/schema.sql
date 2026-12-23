CREATE TABLE IF NOT EXISTS questions (
  id text PRIMARY KEY,
  stack text NOT NULL,
  position integer NOT NULL,
  topic text NOT NULL,
  title text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Beginner', 'Intermediate', 'Advanced')),
  summary text NOT NULL,
  explanation jsonb NOT NULL DEFAULT '[]',
  code_example jsonb,
  key_points jsonb NOT NULL DEFAULT '[]',
  interview_tip text,
  tags jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS questions_stack_position_idx ON questions (stack, position);

CREATE TABLE IF NOT EXISTS practice_sections (
  stack text NOT NULL,
  id text NOT NULL,
  position integer NOT NULL,
  group_name text NOT NULL,
  title text NOT NULL,
  questions jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (stack, id)
);

CREATE TABLE IF NOT EXISTS flow_topics (
  id text PRIMARY KEY,
  position integer NOT NULL,
  title text NOT NULL,
  data jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts (ip, attempted_at);


CREATE TABLE IF NOT EXISTS users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  google_id text NOT NULL UNIQUE,
  email text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS user_sessions_user_idx ON user_sessions (user_id);

CREATE TABLE IF NOT EXISTS user_progress (
  user_id bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('completed', 'bookmarked')),
  question_id text NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, question_id)
);
