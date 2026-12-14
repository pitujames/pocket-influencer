import os, subprocess
from pathlib import Path

root = Path.cwd()
node_bin = str(root / '.qa-temp/node-v24.22.1.exe')
smoke_script = str(root / 'scripts/deployment-smoke.mjs')

env = os.environ.copy()
env['NODE_USE_SYSTEM_CA'] = '1'

res = subprocess.run([node_bin, smoke_script], capture_output=True, text=True, env=env)
print("EXIT:", res.returncode)
print("STDOUT:", res.stdout[-800:] if len(res.stdout) > 800 else res.stdout)
print("STDERR:", res.stderr)
