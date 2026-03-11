class Config:
    DEBUG = False
    HOST = '127.0.0.1'
    PORT = 5000

class DevelopmentConfig(Config):
    DEBUG = True
    HOST = '0.0.0.0'  # Accessible from any network
    PORT = 5000

class ProductionConfig(Config):
    DEBUG = False
    HOST = '0.0.0.0'
    PORT = 8003
