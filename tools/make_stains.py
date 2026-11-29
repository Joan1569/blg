import numpy as np
from scipy import ndimage as nd
from PIL import Image

def noise(shape, scale, rng):
    n = rng.standard_normal(shape)
    n = nd.gaussian_filter(n, scale)
    n -= n.min(); n /= n.max() + 1e-9
    return n

def stain(seed, W=640, H=440, blobs=5, aspect=1.4):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    field = np.zeros((H, W))
    cx, cy = W / 2, H / 2
    for _ in range(blobs):
        bx = cx + rng.uniform(-W * .22, W * .22); by = cy + rng.uniform(-H * .18, H * .18)
        rx = rng.uniform(W * .12, W * .22) * aspect ** .5; ry = rng.uniform(H * .12, H * .22) / aspect ** .5
        field += np.exp(-(((xx - bx) / rx) ** 2 + ((yy - by) / ry) ** 2))
    field += (noise((H, W), 18, rng) - .5) * .9 + (noise((H, W), 5, rng) - .5) * .35 + (noise((H, W), 2, rng) - .5) * .12
    mask = field > .62
    mask = nd.binary_opening(mask, iterations=2)
    lab, n = nd.label(mask)
    if n > 1:
        sizes = nd.sum(mask, lab, range(1, n + 1)); mask = lab == (np.argmax(sizes) + 1)
    mask = nd.binary_fill_holes(mask)
    # 外圍零星的小水滴
    for _ in range(rng.integers(2, 6)):
        ys, xs = np.where(nd.binary_dilation(mask, iterations=6) & ~nd.binary_dilation(mask, iterations=3))
        if len(xs) == 0: break
        k = rng.integers(len(xs)); r = rng.uniform(2, 5)
        mask |= ((xx - xs[k]) ** 2 + (yy - ys[k]) ** 2) < r * r
    d = nd.distance_transform_edt(mask)
    rim = np.exp(-d / 5.5)
    density = .12 + .38 * noise((H, W), 26, rng) + .16 * noise((H, W), 7, rng) + .6 * rim
    # 中間比較淡的水暈：平滑地變淡，沒有硬邊
    bloom = noise((H, W), 34, rng)
    density -= .32 * np.clip((bloom - .5) / .25, 0, 1) ** 2
    # 一側比較淡（水往一個方向流開）
    ang = rng.uniform(0, 2 * np.pi)
    g = (np.cos(ang) * (xx - W / 2) + np.sin(ang) * (yy - H / 2)) / (W / 2)
    density *= np.clip(1 - .45 * (g + .3), .35, 1.15)
    # 顆粒感
    density += (rng.standard_normal((H, W)) * .035)
    density = np.clip(density, 0, 1)
    soft = nd.gaussian_filter(mask.astype(float), 1.1)
    alpha = np.clip(density * soft * .72, 0, 1)
    col = np.array([132, 186, 214], float)  # 淺藍
    img = np.zeros((H, W, 4), np.uint8)
    img[..., :3] = col
    img[..., 3] = (alpha * 255).astype(np.uint8)
    ys, xs = np.where(alpha > .01)
    im = Image.fromarray(img, 'RGBA').crop((max(xs.min() - 4, 0), max(ys.min() - 4, 0), min(xs.max() + 5, W), min(ys.max() + 5, H)))
    return im

for i, (seed, blobs, asp) in enumerate([(3, 5, 1.6), (11, 4, 1.1), (27, 6, 2.0), (42, 3, .9)]):
    stain(seed, blobs=blobs, aspect=asp).save(f'stain{i+1}.png', optimize=True)
print('done')
