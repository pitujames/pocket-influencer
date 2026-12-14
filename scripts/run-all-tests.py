import os, subprocess
from pathlib import Path

root = Path.cwd()
node_bin = str(root / '.qa-temp/node-v24.22.1.exe')
vitest_cli = 'node_modules/vitest/vitest.mjs'

env = os.environ.copy()
env['NODE_USE_SYSTEM_CA'] = '1'

res = subprocess.run([node_bin, vitest_cli, 'run'], capture_output=True, text=True, env=env)
print("EXIT:", res.returncode)
print("STDOUT:", res.stdout[-1500:] if len(res.stdout) > 1500 else res.stdout)
if res.returncode != 0:
    print("STDERR:", res.stderr[-1500:] if len(res.stderr) > 1500 else res.stderr)
