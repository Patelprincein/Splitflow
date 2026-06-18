import sys
import os

# Add current CWD to path if needed (though running as script usually does this for CWD)
sys.path.append(os.getcwd())

try:
    print("Attempting to import backend.main...")
    from backend import main
    print("Import successful!")
except Exception as e:
    print(f"Import failed: {e}")
    import traceback
    traceback.print_exc()
