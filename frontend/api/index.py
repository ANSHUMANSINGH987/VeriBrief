"""Vercel serverless entry point exposing the VeriBrief FastAPI app."""

import sys
from pathlib import Path

_API_DIR = str(Path(__file__).resolve().parent)
if _API_DIR not in sys.path:
    sys.path.insert(0, _API_DIR)

from api.app.main import app  # noqa: E402

__all__ = ["app"]
