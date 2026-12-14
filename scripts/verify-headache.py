import urllib.request

url = 'https://creatorcrew-studio.vercel.app'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as resp:
    html = resp.read().decode('utf-8')

print("Problem 03 search:")
idx = html.find('Shoot karte waqt')
if idx != -1:
    print(html[idx:idx+350])
