import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    DEBUG = False
    HOST = "127.0.0.1"
    PORT = 8000

class DevelopmentConfig(Config):
    DEBUG = True
    HOST = "0.0.0.0"
    PORT = 8000

class ProductionConfig(Config):
    DEBUG = False
    HOST = "0.0.0.0"
    PORT = 8002

def get_config():
    debug_mode = os.getenv("FLASK_DEBUG", "0") == "1"
    return DevelopmentConfig if debug_mode else ProductionConfig
