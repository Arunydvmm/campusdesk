const fs = require('fs');
const path = require('path');

// Find all page.tsx files in app directory
function findPageFiles(dir, files = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory() && !entry.name.startsWith('.') && entry.name !== 'api') {
      findPageFiles(fullPath, files);
    } else if (entry.name === 'page.tsx' || entry.name === 'layout.tsx') {
      files.push(fullPath);
    }
  }
  
  return files;
}

const pageFiles = findPageFiles('./app');
let count = 0;

console.log('Adding dynamic export to pages...\n');

pageFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // Check if it already has dynamic export
  if (content.includes('export const dynamic')) {
    console.log(`⏭️  Skipped (already has): ${file}`);
    return;
  }
  
  // Check if it uses createClient or getUserProfile (needs dynamic)
  if (content.includes('createClient()') || content.includes('getUserProfile()') || 
      content.includes('await cookies()') || content.includes('await supabase')) {
    
    // Find the last import statement
    const lines = content.split('\n');
    let lastImportIndex = -1;
    
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('import ') || 
          (lines[i].trim() === '' && i > 0 && lines[i-1].trim().includes('import '))) {
        lastImportIndex = i;
      } else if (lines[i].trim() !== '' && !lines[i].trim().startsWith('import ')) {
        break;
      }
    }
    
    // Insert after last import
    if (lastImportIndex >= 0) {
      lines.splice(lastImportIndex + 1, 0, '', '// Force dynamic rendering', "export const dynamic = 'force-dynamic'", '');
      
      const newContent = lines.join('\n');
      fs.writeFileSync(file, newContent, 'utf8');
      
      console.log(`✅ Added to: ${file}`);
      count++;
    }
  } else {
    console.log(`⏭️  Skipped (static): ${file}`);
  }
});

console.log(`\n✨ Added dynamic export to ${count} files`);
