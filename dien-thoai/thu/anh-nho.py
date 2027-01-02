"""Ghép ảnh chụp thành một ảnh nhỏ rồi in ra nhật ký, để xem nhanh mà không cần tải cả gói."""
import base64, glob, subprocess, sys
subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--break-system-packages", "pillow"], check=True)
from PIL import Image
f = sorted(glob.glob("chup/*.png"))
if f:
    a = [Image.open(x).convert("RGB") for x in f]
    a = [i.resize((360, round(i.height * 360 / i.width))) for i in a]
    c = Image.new("RGB", (368 * len(a), max(i.height for i in a)), "grey")
    for n, i in enumerate(a): c.paste(i, (368 * n, 0))
    c.save("/tmp/nho.jpg", quality=60)
    b = base64.b64encode(open("/tmp/nho.jpg", "rb").read()).decode()
    print("TEN", " ".join(f))
    for i in range(0, len(b), 4000): print("ANH", b[i:i + 4000])
