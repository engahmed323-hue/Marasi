import os
from PIL import Image, ImageOps


def main() -> None:
    src_path = "public/icon.png" if os.path.exists("public/icon.png") else "icon.png"
    if not os.path.exists(src_path):
        print("Icon not found at public/icon.png or icon.png, skipping icon generation.")
        return

    src = Image.open(src_path).convert("RGBA")
    bg_color = (246, 247, 249, 255)  # #F6F7F9 matching logo background

    def make_square(size: int, scale: float) -> Image.Image:
        canvas = Image.new("RGBA", (size, size), bg_color)
        inner = int(size * scale)
        resized = ImageOps.contain(src, (inner, inner), Image.Resampling.LANCZOS)
        x = (size - resized.width) // 2
        y = (size - resized.height) // 2
        canvas.alpha_composite(resized, (x, y))
        return canvas

    densities = {
        "mipmap-mdpi": (48, 108),
        "mipmap-hdpi": (72, 162),
        "mipmap-xhdpi": (96, 216),
        "mipmap-xxhdpi": (144, 324),
        "mipmap-xxxhdpi": (192, 432),
    }

    res_root = "android/app/src/main/res"
    for folder, (icon_px, fg_px) in densities.items():
        target_dir = os.path.join(res_root, folder)
        os.makedirs(target_dir, exist_ok=True)
        sq = make_square(icon_px, 0.90)
        sq.save(os.path.join(target_dir, "ic_launcher.png"), "PNG")
        sq.save(os.path.join(target_dir, "ic_launcher_round.png"), "PNG")
        fg = make_square(fg_px, 0.62)
        fg.save(os.path.join(target_dir, "ic_launcher_foreground.png"), "PNG")

    values_dir = os.path.join(res_root, "values")
    os.makedirs(values_dir, exist_ok=True)
    with open(
        os.path.join(values_dir, "ic_launcher_background.xml"),
        "w",
        encoding="utf-8",
    ) as f:
        f.write(
            '<?xml version="1.0" encoding="utf-8"?>\n'
            "<resources>\n"
            '    <color name="ic_launcher_background">#F6F7F9</color>\n'
            "</resources>\n"
        )

    print("Marasi Android launcher icons generated successfully.")


if __name__ == "__main__":
    main()
