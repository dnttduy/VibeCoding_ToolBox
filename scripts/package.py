"""Package the source and independent database folders without local dependencies."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
workspace = root.parent
ignored = {'.git', 'node_modules', '.next', 'out', 'dist', 'coverage', 'test-results',
           'playwright-report', 'backups', '__pycache__'}
for project, filename in [('DevToolBox', 'DevToolBox_SourceCode.zip'),
                          ('DevToolBox_Database', 'DevToolBox_Database.zip')]:
    base = workspace / project
    target = workspace / filename
    temporary = target.with_suffix('.tmp')
    with ZipFile(temporary, 'w', ZIP_DEFLATED, compresslevel=6) as archive:
        def add_files(folder):
            for path in sorted(folder.iterdir()):
                if path.name in ignored or path.is_symlink():
                    continue
                if path.is_dir():
                    add_files(path)
                    continue
                if path.name.startswith('.env') and path.name != '.env.example':
                    continue
                if path.suffix in {'.zip', '.tmp', '.pem', '.key', '.tsbuildinfo', '.dump'}:
                    continue
                archive.write(path, path.relative_to(workspace))
        add_files(base)
    with ZipFile(temporary) as archive:
        if archive.testzip():
            raise ValueError(f'Invalid ZIP {filename}')
    temporary.replace(target)
