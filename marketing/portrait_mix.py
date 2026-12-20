"""Compose readable captions and genuine, high-contrast app inserts for vertical films."""
from pathlib import Path
from shutil import copyfile


def portrait_mix(spec, root):
    type_dir = root / 'typography'
    font = type_dir / 'display.ttf'
    copyfile('C:/Windows/Fonts/seguibl.ttf', font)
    screen = Path(spec['screenshot']).resolve().relative_to(Path.cwd().resolve())
    if screen.parent != Path('app-store/screenshots/clean-dec17') or not screen.name.endswith('-crop.png'):
        raise ValueError('Use a clean, genuine Rize screen')
    # Keep the real screen in the correct aspect ratio. A sharp cut to the
    # relevant area makes the small in-app text legible during the second beat.
    snippet_y = spec.get('screenDetailY', 270)
    filters = [
        'eq=contrast=1.06:brightness=.02:saturation=1.19',
        "gblur=sigma=26:enable='gte(t,6)*lt(t,10)'",
        "drawbox=0:0:iw:ih:color=0x06140E@0.78:t=fill:enable='gte(t,6)*lt(t,10)'[plate];"
        f"movie='{screen.as_posix()}',split=2[full][detail];"
        "[full]scale=440:-2:flags=lanczos[phone];"
        "[plate][phone]overlay=x=(W-w)/2:y=263:enable='gte(t,6)*lt(t,8)'[shot];"
        f"[detail]scale=590:-2:flags=lanczos,crop=590:784:0:{int(snippet_y)}[large];"
        "[shot][large]overlay=x=(W-w)/2:y=273:enable='gte(t,8)*lt(t,10)'",
    ]

    def line(content, y, size, start, end, colour='white', stroke=3):
        if not content:
            return
        path = type_dir / f'portrait-{len(filters)}.txt'
        path.write_text(content, encoding='utf-8')
        filters.append(
            f"drawtext=fontfile='{font.as_posix()}':textfile='{path.as_posix()}':"
            f"fontcolor={colour}:fontsize={size}:x=(w-text_w)/2:y='{y}+9*max(0,1-(t-{start})*7)^2':"
            f"borderw={stroke}:bordercolor=0x07130F@0.92:shadowcolor=black@0.45:shadowx=1:shadowy=4:"
            f"enable='gte(t,{start})*lt(t,{end})'"
        )

    mint = '0xA4FDC6'
    for a, b, lead, response in spec['captions']:
        if a == 16:
            continue
        line(lead, 124, 47 if len(lead) < 19 else 43, a, b)
        line(response, 184, 48 if len(response) < 19 else 43, a + .14, b, mint)
    filters.append("drawbox=x=0:y=883:w=720:h=397:color=0x06140E@0.92:t=fill:enable='gte(t,16)'")
    line('Rize', 131, 73, 16, 18, mint)
    line('Get Rize on the App Store', 915, 42, 16, 18, 'white', 1)
    line('For iPhone  ·  Account required', 981, 26, 16, 18, mint, 1)
    return filters
