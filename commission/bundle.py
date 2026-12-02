# 把 index.html 和 img/ 里的图片打包成一个独立的 HTML 文件
import base64, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
s = open('index.html', encoding='utf-8').read()
for n in ('chinatsu', 'nanoka'):
    uri = 'data:image/webp;base64,' + base64.b64encode(open(f'img/{n}.webp', 'rb').read()).decode()
    s = s.replace(f'img/{n}.webp', uri)
out = '明石千夏×垣内菜乃花_角色资料.html'
open(out, 'w', encoding='utf-8').write(s)
print(out, round(os.path.getsize(out) / 1024), 'KB')
