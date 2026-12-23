from PIL import Image, ImageDraw, ImageFont

img = Image.new('RGB', (400, 200), color=(255, 255, 255))
d = ImageDraw.Draw(img)
d.text((10,10), "INSPECTION REPORT", fill=(0,0,0))
d.text((10,50), "PUMP 042: VIBRATION 4.5 mm/s", fill=(255,0,0))
img.save("demo/seed/test_scan.png")
print("Image created.")
