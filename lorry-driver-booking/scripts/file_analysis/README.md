# File analysis utility

This script inventories workspace files, extracts plain-text where possible, and writes per-file JSON plus summary CSV/JSON.

Usage (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r scripts\file_analysis\requirements.txt
python scripts\file_analysis\analyze_files.py --root . --outdir reports\file_reports
```

Notes:
- Docx extraction is optional; install `python-docx` to enable it.
- The script excludes common folders like `.git`, `node_modules`, `build`.
