import psycopg2, os
from pathlib import Path

env_file = Path('.env.local') if Path('.env.local').exists() else Path('.env')
lines = [l for l in env_file.read_text(encoding='utf-8').splitlines() if l.startswith('DATABASE_URL=')]
url = lines[0].split('=', 1)[1].strip().strip('"\'') if lines else ''

conn = psycopg2.connect(url)
cur = conn.cursor()
cur.execute('SELECT id, title, stage, created_at, updated_at FROM projects ORDER BY updated_at DESC;')
rows = cur.fetchall()
print(f"Total projects: {len(rows)}")
for i, r in enumerate(rows):
    print(f"{i+1}. [{r[1]}] (ID: {r[0]}, Stage: {r[2]}, Updated: {r[4]})")
