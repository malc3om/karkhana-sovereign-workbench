from orchestrator.router import laya_engine

def main():
    print("Testing Laya Engine...")
    print("Status:", laya_engine.status())
    
    tasks = [
        "Please summarize the SOP document",
        "Write a python script to reverse a string",
        "What is the procedure for maintenance?",
        "Extract the text from this scan",
    ]
    
    for task in tasks:
        classification = laya_engine.classify(task)
        print(f"Task: '{task}' -> Classification: {classification}")
        print("Status after:", laya_engine.status())

if __name__ == "__main__":
    main()
