import re

file_path = r'C:\Users\sanga\.gemini\antigravity\scratch\moms-kitchen-app\src\app\page.tsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace HTML comments with JSX comments
content = re.sub(r'<!--(.*?)-->', r'{/*\1*/}', content, flags=re.DOTALL)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed JSX comments")
