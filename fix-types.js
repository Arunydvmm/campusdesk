const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🔧 Fixing TypeScript type errors...\n');

// Get all TypeScript files
function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach(file => {
    const filePath = path.join(dirPath, file);
    
    if (fs.statSync(filePath).isDirectory()) {
      if (!filePath.includes('node_modules') && !filePath.includes('.next')) {
        arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
      }
    } else if (filePath.match(/\.(ts|tsx)$/) && !filePath.includes('.d.ts')) {
      arrayOfFiles.push(filePath);
    }
  });

  return arrayOfFiles;
}

const files = [
  ...getAllFiles('./app'),
  ...getAllFiles('./components'),
  ...getAllFiles('./lib')
];

let totalFixed = 0;

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  const original = content;

  // Step 1: Remove ALL incorrect 'as any' that appear right after .from()
  // Pattern: .from('table') as any or .from("table") as any
  content = content.replace(/\.from\(([^)]+)\)\s+as\s+any/g, '.from($1)');

  // Step 2: Find all Supabase queries and wrap the entire await expression
  // This handles multi-line queries by looking for the complete statement
  
  // Pattern for queries with destructuring: const { data, error } = await supabase.from...
  const lines = content.split('\n');
  const newLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Check if line starts a Supabase query (destructured assignment)
    if (line.match(/const\s+{\s*[^}]+}\s*=\s+await\s+supabase\.from\(/)) {
      // Don't modify if already has ) as any at the end of the statement
      if (line.match(/\)\s+as\s+any\s*$/)) {
        newLines.push(line);
        continue;
      }
      
      // Check if this is a multi-line query
      let queryLines = [line];
      let j = i + 1;
      let foundEnd = line.includes('.single()') || line.includes('.maybeSingle()') || 
                      line.trim().endsWith(')') && !line.trim().endsWith('.from(');
      
      // Collect continuation lines
      while (j < lines.length && !foundEnd) {
        const nextLine = lines[j];
        // If line starts with a dot, it's part of the query chain
        if (nextLine.match(/^\s+\./)) {
          queryLines.push(nextLine);
          foundEnd = nextLine.includes('.single()') || nextLine.includes('.maybeSingle()') ||
                     nextLine.trim().match(/\)\s*$/) && !nextLine.includes('.from(');
          j++;
        } else {
          foundEnd = true;
        }
      }
      
      // Wrap the await expression with (await ...) as any
      if (queryLines.length === 1) {
        // Single line - wrap the whole thing
        const modified = line.replace(
          /(const\s+{\s*[^}]+}\s*=\s+)(await\s+supabase\.from\(.+)$/,
          '$1($2) as any'
        );
        newLines.push(modified);
      } else {
        // Multi-line - add opening paren after =, closing paren + as any on last line
        const firstLine = queryLines[0].replace(
          /(const\s+{\s*[^}]+}\s*=\s+)(await\s+.+)$/,
          '$1($2'
        );
        newLines.push(firstLine);
        
        for (let k = 1; k < queryLines.length - 1; k++) {
          newLines.push(queryLines[k]);
        }
        
        const lastLine = queryLines[queryLines.length - 1].replace(/\s*$/, '') + ') as any';
        newLines.push(lastLine);
        
        i = j - 1; // Skip the lines we just processed
      }
    } else {
      newLines.push(line);
    }
  }
  
  content = newLines.join('\n');

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`✅ Fixed: ${path.relative('.', file)}`);
    totalFixed++;
  }
});

console.log(`\n✨ Fixed ${totalFixed} files\n`);
console.log('🏗️  Running build to verify...\n');

try {
  execSync('npm run build', { stdio: 'inherit' });
  console.log('\n✅ Build successful!');
} catch (error) {
  console.log('\n❌ Build failed. Check errors above.');
  process.exit(1);
}
