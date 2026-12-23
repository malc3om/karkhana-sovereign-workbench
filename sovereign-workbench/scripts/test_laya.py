import sys
import traceback
try:
    import laya
    print("Laya imported successfully:", laya.__file__)
except Exception as e:
    print("Failed to import laya:")
    traceback.print_exc()
