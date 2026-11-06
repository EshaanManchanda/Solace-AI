-- Runs once on first database start (mounted into /docker-entrypoint-initdb.d).
-- Gives the Supabase service roles the same password as POSTGRES_PASSWORD.
\set pgpass `echo "$POSTGRES_PASSWORD"`

ALTER USER authenticator WITH PASSWORD :'pgpass';
ALTER USER supabase_auth_admin WITH PASSWORD :'pgpass';
