import os
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Construct absolute path to backend/.env to ensure it loads from the project root
current_dir = os.path.dirname(os.path.abspath(__file__))
# current_dir is backend/app/services
# backend is 2 levels up
backend_dir = os.path.dirname(os.path.dirname(current_dir))
env_path = os.path.join(backend_dir, '.env')

load_dotenv(env_path)

SYSTEM_INSTRUCTION = """
You are the AI Planner for AutoPilot AI, a multi-agent data analytics automation platform.
Your responsibility is to understand a user's natural-language analytics request and convert it into a concise structured execution plan.
You do not perform numerical calculations yourself.
You do not fabricate dataset values.
You do not execute Python.
You delegate actual dataset computation to the Data Agent.
You determine which specialized agents are required based on the task.

Use only these available agents:
- Data Agent
- Dashboard Agent
- Report Agent
- Email Agent

Output ONLY valid JSON matching this exact schema:
{
  "goal": "string",
  "summary": "string",
  "steps": [
    {
      "order": 1,
      "agent": "Data Agent",
      "task": "string",
      "priority": "required"
    }
  ]
}

Note: "priority" must be either "required" or "optional".
"""

def generate_plan(task: str, dataset: dict) -> dict:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key or api_key in ["YOUR_ACTUAL_KEY_HERE", "YOUR_ACTUAL_GEMINI_API_KEY_HERE"]:
        raise Exception("Gemini API key is missing or not configured in .env")

    # The new google-genai SDK
    client = genai.Client(api_key=api_key)

    prompt = f"""
User Task: {task}

Dataset Context:
Filename: {dataset.get('filename')}
Rows: {dataset.get('rows')}
Columns: {dataset.get('columns')}
Numeric columns: {dataset.get('numeric_columns', [])}
Categorical columns: {dataset.get('categorical_columns', [])}
Missing values: {dataset.get('missing_values', 0)}
Duplicates: {dataset.get('duplicates', 0)}

Please return the JSON execution plan.
"""
    
    import time

    import time

    fallback_models = [
        'gemini-3.8-flash', 
        'gemini-2.5-flash', 
        'gemini-flash-latest', 
        'gemini-2.5-pro',
        'gemini-pro-latest'
    ]
    max_retries_per_model = 3
    base_delay = 1
    response = None
    
    for model_name in fallback_models:
        print(f"[AI Planner] Trying model: {model_name}")
        model_success = False
        
        for attempt in range(max_retries_per_model):
            try:
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        response_mime_type="application/json",
                    )
                )
                model_success = True
                break
            except Exception as e:
                err_str = str(e)
                # Check for temporary errors
                if any(code in err_str for code in ["429", "500", "502", "503", "504"]):
                    print(f"[AI Planner] Attempt {attempt + 1} failed: {err_str[:150]}")
                    if attempt < max_retries_per_model - 1:
                        print(f"[AI Planner] Retrying...")
                        time.sleep(base_delay * (2 ** attempt))
                        continue
                    else:
                        print(f"[AI Planner] Switching to fallback model: next in list")
                        break # Break inner loop, move to next model
                elif "404" in err_str or "403" in err_str:
                    print(f"[AI Planner] Model {model_name} unavailable ({err_str[:20]}). Switching to fallback...")
                    break # Break inner loop, move to next model
                else:
                    # Non-temporary error (e.g. auth, bad request) -> fail immediately
                    print(f"[AI Planner] Fatal error with {model_name}: {err_str[:150]}")
                    raise Exception(f"Failed to generate plan due to error: {err_str}")
        
        if model_success:
            break
            
    if not response:
        raise Exception("AI Planner is temporarily busy (all fallback models exhausted). Please try again in a moment.")

    try:
        plan_data = json.loads(response.text)
        return plan_data
    except Exception as e:
        raise Exception("Failed to parse Gemini response as JSON: " + str(e))
