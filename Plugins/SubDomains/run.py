import uvicorn
from app import create_app
from config import get_config

config = get_config()
app = create_app()

if __name__ == "__main__":
    uvicorn.run(app, host=config.HOST, port=config.PORT, reload=config.DEBUG)
