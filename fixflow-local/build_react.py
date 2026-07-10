import os

print("Building React app structure...")
os.makedirs("frontend/src", exist_ok=True)

# 1. package.json
with open("frontend/package.json", "w") as f:
    f.write('''{
  "name": "frontend",
  "private": true,
  "type": "module",
  "scripts": { "dev": "vite" },
  "dependencies": {
    "lucide-react": "latest",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "autoprefixer": "latest",
    "postcss": "latest",
    "tailwindcss": "latest",
    "vite": "^5.0.0"
  }
}''')

# 2. vite.config.js
with open("frontend/vite.config.js", "w") as f:
    f.write('''import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()] })''')

# 3. index.html
with open("frontend/index.html", "w") as f:
    f.write('''<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FixFlow AI</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>''')

# 4. tailwind.config.js
with open("frontend/tailwind.config.js", "w") as f:
    f.write('''export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
}''')

# 5. src/index.css
with open("frontend/src/index.css", "w") as f:
    f.write('''@tailwind base;
@tailwind components;
@tailwind utilities;''')

# 6. src/main.jsx
with open("frontend/src/main.jsx", "w") as f:
    f.write('''import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
)''')

print("✅ React setup generated successfully! You beat the system.")