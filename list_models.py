import urllib.request
import json
import os

api_key = os.environ.get("GOOGLE_AI_API_KEY")
url = f"https://generativelanguage.googleapis.com/v1beta/models?key={api_key}"

try:
    with urllib.request.urlopen(url) as response:
        data = json.loads(response.read().decode())
        
    print("=== Available Models ===")
    for model in data.get('models', []):
        if 'generateContent' in model.get('supportedGenerationMethods', []):
            name = model.get('name')
            print(f"- {name}")
except Exception as e:
    print(f"Error: {e}")
