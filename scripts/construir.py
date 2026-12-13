#!/usr/bin/env python3
"""Compatibilidade opcional: a construção é Haskell, sem geradores Python.

Prefira sh scripts/construir_haskell.sh sync (ou sync-check).
Este comando antigo apenas substitui seu processo pelo construtor Haskell.
"""
import os
from pathlib import Path
import sys

if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--check']):
        sys.exit('Uso: construir.py [--check]; prefira construir_haskell.sh sync|sync-check')
    script = Path(__file__).resolve().with_name('construir_haskell.sh')
    os.execv('/bin/sh', ['sh', str(script), 'sync-check' if sys.argv[1:] else 'sync'])
