import json
import os

changes_path = r"E:\uniconnect2\scratch\today_changes.json"
with open(changes_path, 'r', encoding='utf-8') as f:
    changes = json.load(f)

def clean_string(s):
    if not isinstance(s, str):
        return s
    # If the string starts and ends with quotes, it might be a JSON-encoded string
    if s.startswith('"') and s.endswith('"'):
        try:
            return json.loads(s)
        except:
            return s.strip('"')
    return s

# Undo in reverse order
for change in reversed(changes):
    name = change["name"]
    args = change["args"]
    
    # args itself might be a string in the log, but extracted as a dict in our JSON
    # If it's a dict, we still need to clean the values
    target_file = clean_string(args.get("TargetFile"))
    if not target_file:
        continue
    
    target_file = target_file.replace("\\\\", "\\") # Fix windows paths
    if not os.path.exists(target_file):
        print(f"File not found: {target_file}")
        continue

    with open(target_file, 'r', encoding='utf-8') as f:
        content = f.read()

    if name == "replace_file_content":
        target_content = clean_string(args.get("TargetContent"))
        replacement_content = clean_string(args.get("ReplacementContent"))
        
        if replacement_content in content:
            new_content = content.replace(replacement_content, target_content)
            with open(target_file, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print(f"Undid replace in {target_file}")
        else:
            # Try with different line endings if match fails
            if replacement_content.replace('\r\n', '\n') in content.replace('\r\n', '\n'):
                 print(f"Partial match (line endings) in {target_file}, but skipping to avoid corruption")
            else:
                 print(f"Skipped replace in {target_file}: replacement content not found")

    elif name == "multi_replace_file_content":
        chunks_raw = args.get("ReplacementChunks", [])
        if isinstance(chunks_raw, str):
            try:
                chunks = json.loads(chunks_raw)
            except:
                print(f"Failed to parse chunks for {target_file}")
                continue
        else:
            chunks = chunks_raw
            
        modified = False
        for chunk in reversed(chunks):
            target_content = clean_string(chunk.get("TargetContent"))
            replacement_content = clean_string(chunk.get("ReplacementContent"))
            if replacement_content in content:
                content = content.replace(replacement_content, target_content)
                modified = True
        
        if modified:
            with open(target_file, 'w', encoding='utf-8') as f:
                f.write(content)
            print(f"Undid multi-replace in {target_file}")
        else:
            print(f"Skipped multi-replace in {target_file}: no chunks found")

    elif name == "write_to_file":
        # For write_to_file, if it was an overwrite, we might have the original state in a previous change
        # But if it's a new file, we should just delete it.
        # How do we know if it was new? We don't easily from the logs unless we saw a ViewFile first.
        # However, for 'events.html', 'settings.html', etc., they seem new today.
        if "events.html" in target_file or "settings.html" in target_file or "idle-logout.js" in target_file:
            # os.remove(target_file)
            # print(f"Deleted new file: {target_file}")
            pass

print("Undo process complete.")
