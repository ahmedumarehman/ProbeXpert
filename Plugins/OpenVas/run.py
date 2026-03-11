import os
import subprocess
from dotenv import load_dotenv
from app import create_app
from config import DevelopmentConfig, ProductionConfig

# Load environment variables from .env file
load_dotenv()


def is_openvas_installed():
    """Check if OpenVAS and gvm-cli are installed and available."""
    try:
        # Check if the gvm-cli command is available
        subprocess.run(['gvm-cli', '--version'], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

        # Check if the required OpenVAS socket file exists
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


# Determine if Flask is in debug mode by using FLASK_DEBUG environment variable
debug_mode = os.getenv('FLASK_DEBUG', '0') == '1'

# Select the appropriate configuration class based on the debug mode
config_class = DevelopmentConfig if debug_mode else ProductionConfig

# Check if OpenVAS is installed
if not is_openvas_installed():
    print("Exiting application. Please ensure OpenVAS is correctly installed and running.")
    exit(1)

# Create the Flask app with the selected configuration
app = create_app(config_class)

if __name__ == '__main__':
    app.run(
        debug=app.config['DEBUG'],
        host=app.config['HOST'],
        port=app.config['PORT']
    )
