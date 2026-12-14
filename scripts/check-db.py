import os, json
from pathlib import Path

# Check .env or .env.local
env_file = Path('.env.local') if Path('.env.local').exists() else Path('.env')
print("Reading env file:", env_file)
if env_file.exists():
    for line in env_file.read_text(encoding='utf-8').splitlines():
        if line.startswith('DATABASE_URL='):
            db_url = line.split('=', 1)[1].strip().strip('"').strip("'")
            print("DB URL present:", bool(db_url))
            try:
                import psycopg2
                conn = psycopg2.connect(db_url)
                cur = conn.cursor()
                cur.execute("SELECT id, name, dna FROM channels;")
                rows = cur.fetchall()
                print("Found channels:", len(rows))
                for r in rows:
                    print(f"ID: {r[0]}, Name: {r[1]}, DNA: {r[2]}")
            except Exception as e:
                print("DB connection error:", e)
