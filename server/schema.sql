CREATE TABLE IF NOT EXISTS projects (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id text NOT NULL,
  title varchar(100) NOT NULL CHECK(length(trim(title)) >= 3),
  description varchar(2000) NOT NULL CHECK(length(trim(description)) >= 10),
  skills varchar(180) NOT NULL,
  budget integer NOT NULL CHECK (budget BETWEEN 1 AND 100000000),
  deadline date NOT NULL,
  status text NOT NULL DEFAULT 'Open' CHECK(status IN ('Open','Closed')),
  created_at timestamptz DEFAULT now()
);
