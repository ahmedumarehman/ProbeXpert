from fastapi import FastAPI
from .routes import router as main_router

def create_app():
    app = FastAPI(title="Subdomain Finder API")
 
    app.include_router(main_router)

    return app
