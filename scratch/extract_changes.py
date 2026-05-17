import json
import os

log_path = r"C:\Users\comdh\.gemini\antigravity\brain\d9ef3a4c-f866-41ce-90e1-33a64c41a91a\.system_generated\logs\overview.txt"
if not os.path.exists(log_path):
    print("Log not found")
    exit()

changes = []
with open(log_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
            if data.get("type") == "PLANNER_RESPONSE" and "tool_calls" in data:
                for call in data["tool_calls"]:
                    name = call.get("name")
                    args = call.get("args")
                    if name in ["replace_file_content", "multi_replace_file_content", "write_to_file"]:
                        changes.append({"name": name, "args": args})
        except:
            continue

# Output the changes in a structured way to a scratch file
output_path = r"E:\uniconnect2\scratch\today_changes.json"
with open(output_path, 'w', encoding='utf-8') as f:
    json.dump(changes, f, indent=2)

print(f"Extracted {len(changes)} changes to {output_path}")
