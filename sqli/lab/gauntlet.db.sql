-- Teaching rebuild of picoCTF Web Gauntlet (2020 Mini Competition).
-- Schema and round filters match the public challenge; database is SQLite.
-- The flag shown by this lab is an explicit local placeholder, not a claimed live flag.

DROP TABLE IF EXISTS users;

CREATE TABLE users (
    username TEXT NOT NULL,
    password TEXT NOT NULL
);

INSERT INTO users (username, password) VALUES (
    'admin', 'admin_pass_placeholder'
);
