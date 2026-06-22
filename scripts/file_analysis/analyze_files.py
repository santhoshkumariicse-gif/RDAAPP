import argparse
import json
import hashlib
import os
from pathlib import Path
from datetime import datetime

try:
    import docx
    HAVE_DOCX = True
except Exception:
    HAVE_DOCX = False

TEXT_EXTS = {'.md', '.txt', '.js', '.json', '.yaml', '.yml', '.dart', '.py', '.ts', '.html', '.css'}
EXCLUDE_DIRS = {'.git', 'node_modules', 'build', 'dist', '__pycache__', '.venv', 'venv'}


def sha256_of_file(path: Path, chunk_size: int = 8192) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(chunk_size), b''):
            h.update(chunk)
    return h.hexdigest()


def read_text(path: Path, max_bytes: int = 1024 * 1024):
    try:
        with path.open('r', encoding='utf-8', errors='replace') as f:
            return f.read(max_bytes)
    except Exception:
        return None


def extract_docx(path: Path):
    if not HAVE_DOCX:
        return None
    try:
        doc = docx.Document(str(path))
        paragraphs = [p.text for p in doc.paragraphs if p.text]
        return '\n\n'.join(paragraphs)
    except Exception:
        return None


def file_record(root: Path, path: Path):
    rel = path.relative_to(root)
    stat = path.stat()
    ext = path.suffix.lower()
    rec = {
        'path': str(rel).replace('\\', '/'),
        'abs_path': str(path),
        'size': stat.st_size,
        'mtime': datetime.utcfromtimestamp(stat.st_mtime).isoformat() + 'Z',
        'ext': ext or None,
        'sha256': None,
        'text_snippet': None,
        'word_count': None,
    }

    try:
        rec['sha256'] = sha256_of_file(path)
    except Exception:
        rec['sha256'] = None

    if ext in TEXT_EXTS:
        txt = read_text(path)
        if txt is not None:
            rec['text_snippet'] = txt[:1000]
            rec['word_count'] = len(txt.split())
    elif ext == '.docx':
        txt = extract_docx(path)
        if txt is not None:
            rec['text_snippet'] = txt[:1000]
            rec['word_count'] = len(txt.split())

    return rec


def should_exclude(path: Path, root: Path):
    for part in path.relative_to(root).parts:
        if part in EXCLUDE_DIRS:
            return True
    return False


def scan(root: Path, outdir: Path, max_files: int = None):
    outdir.mkdir(parents=True, exist_ok=True)
    records = []
    count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        # prune excluded dirs
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fname in filenames:
            path = Path(dirpath) / fname
            if should_exclude(path, root):
                continue
            try:
                rec = file_record(root, path)
                records.append(rec)
                # write per-file json
                safe_name = rec['path'].replace('/', '__')
                with (outdir / (safe_name + '.json')).open('w', encoding='utf-8') as f:
                    json.dump(rec, f, ensure_ascii=False, indent=2)
            except Exception as e:
                print('skip', path, e)
            count += 1
            if max_files and count >= max_files:
                break
        if max_files and count >= max_files:
            break

    # summary files
    inv_path = outdir / 'inventory.json'
    with inv_path.open('w', encoding='utf-8') as f:
        json.dump(records, f, ensure_ascii=False, indent=2)

    # CSV summary
    try:
        import csv
        csv_path = outdir / 'inventory.csv'
        with csv_path.open('w', newline='', encoding='utf-8') as cf:
            writer = csv.writer(cf)
            writer.writerow(['path', 'ext', 'size', 'mtime', 'word_count'])
            for r in records:
                writer.writerow([r['path'], r.get('ext'), r.get('size'), r.get('mtime'), r.get('word_count')])
    except Exception:
        pass

    print(f'scanned {len(records)} files, outputs in {outdir}')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--root', default='.', help='Workspace root to scan')
    p.add_argument('--outdir', default='reports/file_reports', help='Output folder for reports')
    p.add_argument('--max-files', type=int, default=0, help='Limit number of files scanned (0 = all)')
    args = p.parse_args()
    root = Path(args.root).resolve()
    outdir = Path(args.outdir)
    max_files = args.max_files or None
    scan(root, outdir, max_files)


if __name__ == '__main__':
    main()
