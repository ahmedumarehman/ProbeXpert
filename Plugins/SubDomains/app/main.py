from fastapi import FastAPI
from app.routes import router as subdomain_router

app = FastAPI()

app.include_router(subdomain_router)
