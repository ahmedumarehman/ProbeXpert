import os
import uvicorn
from dotenv import load_dotenv
from app.main import app
from config import DevelopmentConfig, ProductionConfig

load_dotenv()


def is_openvas_installed():
    """Check if OpenVAS and gvm-cli are installed and available."""
    import subprocess
    try:
        subprocess.run(
            ['gvm-cli', '--version'],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )

        socket_path = '/run/gvmd/gvmd.sock'
        if not os.path.exists(socket_path):
            print(
                f"Error: OpenVAS socket not found at {socket_path}. Is OpenVAS running?")
            return False

        return True
    except FileNotFoundError:
        print("Error: gvm-cli command not found. Please install OpenVAS.")
        return False
    except Exception as e:
        print(f"Error while checking OpenVAS installation: {e}")
        return False

debug_mode = os.getenv('FLASK_DEBUG', '0') == '1'
config = DevelopmentConfig if debug_mode else ProductionConfig

if not is_openvas_installed():
    print("Exiting application. Please ensure OpenVAS is correctly installed and running.")
    exit(1)

if __name__ == '__main__':
    if config.DEBUG:
        uvicorn.run("app.main:app", host=config.HOST,
                    port=config.PORT, reload=True)
    else:
        uvicorn.run(app, host=config.HOST, port=config.PORT)
