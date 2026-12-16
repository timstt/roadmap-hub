CREATE TABLE users (
  id            INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,
  role          TEXT        NOT NULL DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name     TEXT    NOT NULL,
  slug     TEXT    NOT NULL UNIQUE,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT
);

CREATE TABLE ideas (
  id          INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  author_id   INTEGER NOT NULL REFERENCES users(id)    ON DELETE RESTRICT,
  title       TEXT    NOT NULL,
  description TEXT,
  status      TEXT    NOT NULL DEFAULT 'new'
              CHECK (status IN ('new', 'planned', 'in_progress', 'shipped')),
  reach       INTEGER CHECK (reach >= 0),
  impact      NUMERIC CHECK (impact >= 0),
  confidence  INTEGER CHECK (confidence BETWEEN 0 AND 100),
  effort      NUMERIC CHECK (effort > 0)
);

CREATE INDEX ideas_product_id_idx ON ideas (product_id);

CREATE TABLE votes (
  user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  idea_id    INTEGER     NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, idea_id)
);

CREATE INDEX votes_idea_id_idx ON votes (idea_id);

CREATE TABLE comments (
  id         INTEGER     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  idea_id    INTEGER     NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
  author_id  INTEGER     NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  body       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX comments_idea_id_idx ON comments (idea_id);
