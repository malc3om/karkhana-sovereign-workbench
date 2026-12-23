import json
from orchestrator.tools.ocr_vision import extract_findings

print("Testing Vision Live: Qwen3-VL-4B via SSH tunnel...")
try:
    result = extract_findings("test_scan.png", verify=False)
    print("----- RESULT -----")
    print(result)
except Exception as e:
    print("----- ERROR -----")
    print(e)
