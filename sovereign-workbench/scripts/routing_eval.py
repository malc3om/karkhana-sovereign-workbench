import os
import json
from orchestrator.router.router import route
from orchestrator.registry import Registry
from orchestrator.config import REGISTRY_PATH

EVAL_PROMPTS = [
    # Maintenance drafts
    ("Draft an approval note for the pump replacement", "maintenance-approval-drafter"),
    ("Please generate an approval document for the new HVAC unit", "maintenance-approval-drafter"),
    ("Write a maintenance approval note for the boiler repair", "maintenance-approval-drafter"),
    ("Draft signable Word note for fixing the chiller", "maintenance-approval-drafter"),
    ("Draft an approval note based on the compressor inspection", "maintenance-approval-drafter"),
    
    # Internal tools
    ("Write a python script to parse these logs", "internal-tools-engineer"),
    ("Create a tool to extract data from these CSVs", "internal-tools-engineer"),
    ("Build an internal python script for log analysis", "internal-tools-engineer"),
    ("I need a script that runs on schedule to backup files", "internal-tools-engineer"),
    ("Write a bash script to monitor CPU usage", "internal-tools-engineer"),
    
    # Inspection reviewer
    ("Review the attached P&ID drawing for discrepancies", "inspection-drawing-reviewer"),
    ("Analyze this inspection report", "inspection-drawing-reviewer"),
    ("Review the welding inspection drawing", "inspection-drawing-reviewer"),
    ("Extract findings from the scanned pump drawing", "inspection-drawing-reviewer"),
    ("Check the P&ID against the new inspection findings", "inspection-drawing-reviewer"),
    
    # Fallback/General
    ("What is the capital of France?", "general"),
    ("Explain how to boil an egg.", "general"),
    ("Hello how are you?", "general"),
    ("Translate this to French.", "general"),
    ("What's the weather like today?", "general")
]

def run_eval():
    reg = Registry.load(REGISTRY_PATH)
    
    results = []
    correct = 0
    total = len(EVAL_PROMPTS)
    
    for prompt, expected in EVAL_PROMPTS:
        # Use the class name of the result instead of string if it's an object, 
        # or we might need to extract the role_id depending on how it's implemented.
        try:
            decision = route(prompt, [], registry=reg)
            # The decision contains role_id
            actual = decision.role_id
            if not actual:
                actual = "general"
        except Exception as e:
            actual = f"error: {str(e)}"
            
        is_match = actual == expected
        if is_match:
            correct += 1
            
        results.append({
            "prompt": prompt,
            "expected": expected,
            "actual": actual,
            "match": is_match
        })
        
    accuracy = (correct / total) * 100
    
    report = f"""# Routing Calibration Report

**Total Evaluated:** {total}
**Accuracy:** {accuracy:.1f}%

## Breakdown

| Prompt | Expected Role | Actual Role | Match |
|--------|---------------|-------------|-------|
"""
    for res in results:
        match_icon = "✅" if res["match"] else "❌"
        report += f"| {res['prompt']} | {res['expected']} | {res['actual']} | {match_icon} |\n"
        
    os.makedirs("eval", exist_ok=True)
    with open("eval/report.md", "w", encoding="utf-8") as f:
        f.write(report)
        
    print(f"Eval completed. Accuracy: {accuracy:.1f}%. Report saved to eval/report.md")

if __name__ == "__main__":
    run_eval()
