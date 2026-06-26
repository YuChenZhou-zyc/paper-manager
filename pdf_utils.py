import pathlib
import opendataloader_pdf

_cache: dict[str, str] = {}


def get_paper_markdown(name: str, workspace: pathlib.Path) -> str:
    if name in _cache:
        return _cache[name]

    stem = pathlib.Path(name).stem
    cache_path = workspace / '.cache' / (stem + '.md')

    if cache_path.exists():
        text = cache_path.read_text(encoding='utf-8')
        _cache[name] = text
        return text

    pdf_path = workspace / 'PDFs' / name
    cache_dir = workspace / '.cache'
    cache_dir.mkdir(parents=True, exist_ok=True)

    opendataloader_pdf.convert(
        input_path=str(pdf_path),
        output_dir=str(cache_dir),
        format='markdown',
        quiet=True,
        image_output='off',
    )

    text = cache_path.read_text(encoding='utf-8')
    _cache[name] = text
    return text
