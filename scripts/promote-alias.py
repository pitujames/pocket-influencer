import os, subprocess
from pathlib import Path

root = Path.cwd()
node_bin = str(root / '.qa-temp/node-v24.22.1.exe')
vc_entry = 'D:/npm-global/node_modules/vercel/dist/vc.js'

args = [
    node_bin,
    vc_entry,
    'alias',
    'set',
    'dpl_HXdtY7MZAkTh2RRavb65B8Uoc8q5',
    'creatorcrew-studio.vercel.app',
    '--scope', 'team_QKppX7dumCalhCcjpAKi8bsD',
]

env = os.environ.copy()
env['NODE_USE_SYSTEM_CA'] = '1'

run = subprocess.run(args, capture_output=True, text=True, encoding='utf-8', env=env)
print("EXIT:", run.returncode)
print("STDOUT:", run.stdout)
print("STDERR:", run.stderr)
