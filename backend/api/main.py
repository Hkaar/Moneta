"""FastAPI app: loads the search engine once at startup."""
from __future__ import annotations

import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import router
from moneta import config
from moneta.indexes import get_engine
from moneta.spell import load_words


@asynccontextmanager
async def lifespan(_: FastAPI):
    get_engine()
    load_words(config.WORDS_PATH)
    yield


app = FastAPI(title="Moneta", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()],
    allow_methods=["GET"],
    allow_headers=["*"],
)
app.include_router(router)
