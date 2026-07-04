import re

html_file = r'C:\Users\sanga\AppData\Local\Temp\968d499c-75aa-4afa-8681-57e6e589fb2f_website-72a486c1-c1b8-4f58-bc25-f7cc883e875d.zip.b2f\index.html'

with open(html_file, 'r', encoding='utf-8') as f:
    content = f.read()

# Extract the body
body_match = re.search(r'<body[^>]*>(.*?)</body>', content, re.DOTALL | re.IGNORECASE)
body_html = body_match.group(1) if body_match else ""

# Remove <script> tags from body
body_html = re.sub(r'<script.*?>.*?</script>', '', body_html, flags=re.DOTALL)

# Convert class to className
body_html = body_html.replace('class=', 'className=')
# Convert for to htmlFor
body_html = body_html.replace('for=', 'htmlFor=')
# Convert inline styles if any (simplistic approach)
body_html = body_html.replace('style="animation-delay: 0s;"', 'style={{ animationDelay: "0s" }}')
body_html = body_html.replace('style="animation-delay: 0.5s;"', 'style={{ animationDelay: "0.5s" }}')
body_html = body_html.replace('style="animation-delay: 1s;"', 'style={{ animationDelay: "1s" }}')
body_html = body_html.replace('style="animation-delay: 1.5s;"', 'style={{ animationDelay: "1.5s" }}')

# Fix self-closing tags (img, input, hr, br)
body_html = re.sub(r'(<(img|input|hr|br)[^>]*?)(?<!/)>', r'\1 />', body_html)
# SVG fixes
body_html = body_html.replace('stroke-width', 'strokeWidth')
body_html = body_html.replace('stroke-linecap', 'strokeLinecap')
body_html = body_html.replace('stroke-dasharray', 'strokeDasharray')
body_html = body_html.replace('stroke-dashoffset', 'strokeDashoffset')
body_html = body_html.replace('stop-color', 'stopColor')

# Fix inline onclicks (remove them for now, we'll implement via React state later or just leave them if they don't break JSX)
body_html = re.sub(r'onclick="[^"]*"', '', body_html)
body_html = re.sub(r'oninput="[^"]*"', '', body_html)

# Add it to a page.tsx template
react_component = f"""
"use client";
import React, {{ useEffect, useState }} from 'react';
import AIAssistantWidget from '@/components/AIAssistantWidget';

export default function Page() {{
    const [recipes, setRecipes] = useState([]);
    
    useEffect(() => {{
        fetch('/api/recipes').then(r => r.json()).then(data => setRecipes(data));
    }}, []);

    return (
        <div className="min-h-screen">
            {{/* Extracted HTML from DesignArena */}}
            {body_html}
            
            <AIAssistantWidget />
        </div>
    );
}}
"""

with open(r'C:\Users\sanga\.gemini\antigravity\scratch\moms-kitchen-app\src\app\page.tsx', 'w', encoding='utf-8') as f:
    f.write(react_component)

print("Successfully converted index.html to page.tsx")
