from fastapi import FastAPI
import logging
from app.routes import router as main_router

app = FastAPI(title="OWASP ZAP API", version="1.2.0")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

app.include_router(main_router)
