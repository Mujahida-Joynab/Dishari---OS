CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, role TEXT NOT NULL CHECK(role IN ('student','teacher','employer','admin')),
 name TEXT NOT NULL, auth TEXT UNIQUE NOT NULL, approved INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sessions (
 token TEXT PRIMARY KEY, uid TEXT REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expired ON sessions(expires);
CREATE TABLE IF NOT EXISTS work (
 id TEXT PRIMARY KEY, uid TEXT REFERENCES users(id), topic TEXT NOT NULL, answer TEXT NOT NULL,
 feedback TEXT, passed INTEGER DEFAULT 0, reviewer TEXT REFERENCES users(id), created INTEGER DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS portfolio ON work(uid,created);
CREATE INDEX IF NOT EXISTS queue ON work(passed,created);
CREATE TABLE IF NOT EXISTS consent (
 wid TEXT REFERENCES work(id), employer TEXT REFERENCES users(id), state TEXT CHECK(state IN ('pending','yes','no')),
 PRIMARY KEY(wid,employer)
);
CREATE TABLE IF NOT EXISTS limits (bucket TEXT PRIMARY KEY, n INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS review_history ON work(reviewer,created);
CREATE TABLE IF NOT EXISTS assignments(
 code TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES users(id), subject TEXT NOT NULL,
 title TEXT NOT NULL, prompt TEXT NOT NULL, open INTEGER NOT NULL DEFAULT 1,
 created INTEGER NOT NULL DEFAULT(unixepoch())
);
CREATE INDEX IF NOT EXISTS teacher_tasks ON assignments(owner,created);
CREATE TABLE IF NOT EXISTS assigned_work(
 wid TEXT PRIMARY KEY REFERENCES work(id), code TEXT NOT NULL REFERENCES assignments(code)
);
CREATE INDEX IF NOT EXISTS by_task ON assigned_work(code);
CREATE TABLE IF NOT EXISTS drills(code TEXT REFERENCES assignments(code),uid TEXT REFERENCES users(id),PRIMARY KEY(code,uid));
CREATE INDEX IF NOT EXISTS drill_inbox ON drills(uid);
CREATE TABLE IF NOT EXISTS messages(wid TEXT,employer TEXT,sender TEXT,body TEXT,created INTEGER DEFAULT(unixepoch()),FOREIGN KEY(wid,employer) REFERENCES consent(wid,employer));
CREATE INDEX IF NOT EXISTS thread ON messages(wid,employer);
CREATE TABLE IF NOT EXISTS progress(uid TEXT,lesson TEXT,created INTEGER DEFAULT(unixepoch()),PRIMARY KEY(uid,lesson));
CREATE TABLE IF NOT EXISTS streams(uid TEXT PRIMARY KEY,stream TEXT);
CREATE TABLE IF NOT EXISTS mistakes(wid TEXT PRIMARY KEY,tag TEXT);
CREATE TABLE IF NOT EXISTS release7(version INTEGER PRIMARY KEY);
CREATE TABLE IF NOT EXISTS family_keys(uid TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,hash TEXT UNIQUE NOT NULL,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS family_sessions(token TEXT PRIMARY KEY,access_hash TEXT REFERENCES family_keys(hash) ON DELETE CASCADE,expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS release8(version INTEGER PRIMARY KEY);
