CREATE TABLE team_task_creates (
  user_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  created_revision INTEGER NOT NULL,
  PRIMARY KEY (user_id, request_id)
);
