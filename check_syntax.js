const fs = require('fs');
const path = require('path');
const vm = require('vm');

const files = [
  'audio.js',
  'upgrades.js',
  'physics.js',
  'renderer.js',
  'ai.js',
  'multiplayer.js',
  'app.js'
];

console.log("🔍 Starting deep syntax validation on client JS files...");

files.forEach(file => {
  const filePath = path.join(__dirname, file);
  try {
    let code = fs.readFileSync(filePath, 'utf8');
    
    // Strip ES6 import/export syntax for validation in standard vm.Script
    // This allows us to validate standard syntax errors like missing brackets, commas, etc.
    code = code
      .replace(/import\s+[\s\S]*?\s+from\s+['"].*?['"];?/g, '// import stripped')
      .replace(/export\s+(const|let|var|class|function|default)/g, '$1')
      .replace(/export\s+\{[\s\S]*?\};?/g, '// export stripped');
    
    new vm.Script(code, { filename: file });
    console.log(`✅ ${file} parsed successfully (no syntax errors).`);
  } catch (err) {
    console.error(`❌ Syntax Error in ${file}:`);
    console.error(err.stack || err);
  }
});
