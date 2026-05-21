from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from config import settings
from db.database import init_db
from routers import dashboard_api, hermes_forward, owners as owners_router
from telegram import bot as tg_bot
from tools.owner_registry import load_registered_owners, seed_from_env

logging.basicConfig(
    level=getattr(logging, (settings.LOG_LEVEL or "INFO").upper(), logging.INFO),
    format="%(asctime)s %(levelname)-5s %(name)s · %(message)s",
)
log = logging.getLogger("aens")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    seeded = await seed_from_env()
    if seeded:
        log.info("Seeded %d owners from .env into DB", seeded)
    await load_registered_owners()
    loop = asyncio.get_event_loop()
    tg_bot.start_background(loop)
    log.info("AENS Restaurant Agent Hub started on port %s", settings.PORT)
    try:
        yield
    finally:
        await tg_bot.shutdown()


app = FastAPI(title="AENS Restaurant Agent Hub", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(hermes_forward.router)
app.include_router(dashboard_api.router)
app.include_router(owners_router.router)


STATIC_DIR = Path(__file__).resolve().parent / "static"
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
async def root():
    idx = STATIC_DIR / "index.html"
    if idx.exists():
        return FileResponse(idx)
    return {"service": "AENS Restaurant Agent Hub", "ok": True}


@app.get("/src/{filename:path}")
async def serve_src(filename: str):
    target = STATIC_DIR / "src" / filename
    if not target.exists():
        return {"error": "not found"}
    return FileResponse(target)


@app.get("/tweaks-panel.jsx")
async def tweaks_panel():
    return FileResponse(STATIC_DIR / "tweaks-panel.jsx")


@app.get("/healthz")
async def health():
    return {"ok": True}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="0.0.0.0", port=settings.PORT, reload=False)
