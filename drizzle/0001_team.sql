CREATE TABLE team_board (project_key TEXT PRIMARY KEY CHECK (project_key = 'IKTB'), revision INTEGER NOT NULL, payload TEXT NOT NULL);
