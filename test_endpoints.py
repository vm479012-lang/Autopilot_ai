import requests
import json
import io

BASE_URL = "http://127.0.0.1:8000"

print("--- Testing /api/health ---")
r_health = requests.get(f"{BASE_URL}/api/health")
print(f"Status: {r_health.status_code}")
print(f"Response: {r_health.text}\n")

print("--- Testing /api/analyze-csv ---")
csv_data = "col1,col2\n1,2\n3,4"
files = {'file': ('test.csv', io.StringIO(csv_data), 'text/csv')}
r_analyze = requests.post(f"{BASE_URL}/api/analyze-csv", files=files)
print(f"Status: {r_analyze.status_code}")
try:
    print(f"Response: {r_analyze.json()}\n")
    metadata = r_analyze.json().get('metadata')
except:
    print(f"Response: {r_analyze.text}\n")
    metadata = None

if metadata:
    print("--- Testing /api/plan ---")
    payload = {
        "task": "Create a dashboard showing col1 over time",
        "dataset": metadata
    }
    r_plan = requests.post(f"{BASE_URL}/api/plan", json=payload)
    print(f"Status: {r_plan.status_code}")
    print(f"Response: {r_plan.text}\n")
