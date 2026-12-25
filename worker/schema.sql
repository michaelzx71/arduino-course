CREATE TABLE feedback_likes (
  work TEXT NOT NULL,
  visitor TEXT NOT NULL,
  PRIMARY KEY (work, visitor)
);
--> statement-breakpoint
CREATE TABLE feedback_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work TEXT NOT NULL,
  visitor TEXT NOT NULL,
  request_id TEXT NOT NULL,
  parent_id INTEGER,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  UNIQUE (visitor, request_id),
  FOREIGN KEY (parent_id) REFERENCES feedback_comments (id)
);
--> statement-breakpoint
CREATE INDEX feedback_comments_work ON feedback_comments (work, deleted, id);
--> statement-breakpoint
CREATE TABLE feedback_limits (
  scope TEXT NOT NULL,
  window INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (scope, window)
);
--> statement-breakpoint
CREATE INDEX feedback_limits_window ON feedback_limits (window);
