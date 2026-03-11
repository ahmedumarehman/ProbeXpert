import os
import uvicorn
from dotenv import load_dotenv
from app.main import app
from config import DevelopmentConfig, ProductionConfig

load_dotenv()

debug_mode = os.getenv('DEBUG_CHK', '0') == '1'
config = DevelopmentConfig if debug_mode else ProductionConfig

if __name__ == '__main__':
    if config.DEBUG:
        uvicorn.run("app.main:app", host=config.HOST,
                    port=config.PORT, reload=True)
    else:
        uvicorn.run(app, host=config.HOST, port=config.PORT)
