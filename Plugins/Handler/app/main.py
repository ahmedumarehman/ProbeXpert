from fastapi import FastAPI
from app.routes import router as scan_router

app = FastAPI(title="Your FastAPI Application", version="1.0.0")

# Include the scan routes
app.include_router(scan_router)
