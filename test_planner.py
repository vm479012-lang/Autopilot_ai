import os
from dotenv import load_dotenv

load_dotenv('backend/.env')

from backend.app.services.ai_planner import generate_plan

task = "Analyze the churn dataset"
dataset = {
    "filename": "users.csv",
    "rows": 100,
    "columns": 5,
    "numeric_columns": ["age", "balance"],
    "categorical_columns": ["status"],
    "missing_values": 0,
    "duplicates": 0
}

print("Testing generate_plan...")
try:
    plan = generate_plan(task, dataset)
    print("Success!")
    print(plan)
except Exception as e:
    print(f"Failed with exception: {e}")
