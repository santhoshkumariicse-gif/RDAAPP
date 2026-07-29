const fs = require('fs');
const path = require('path');

const directory = process.argv[2] || process.cwd();

const excludeDirs = ['node_modules', '.git', 'dist', 'build', 'android', 'ios', 'coverage', '.next'];
const includeExts = ['.js', '.jsx', '.ts', '.tsx', '.json', '.html', '.css', '.md', '.yaml', '.yml', '.env', '.env.example', '.env.local', '.env.production', '.prisma', '.dart'];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      if (!excludeDirs.includes(path.basename(file))) {
        results = results.concat(walk(file));
      }
    } else {
      const ext = path.extname(file);
      const basename = path.basename(file);
      if (includeExts.includes(ext) || basename.startsWith('.env')) {
        results.push(file);
      }
    }
  });
  return results;
}

const files = walk(directory);
let updatedFiles = 0;

files.forEach(file => {
  try {
    let content = fs.readFileSync(file, 'utf8');
    let original = content;

    // Ordered replacements to avoid double replacements
    content = content.replace(/RDA/gi, 'RDA');
    content = content.replace(/rda-frontend/g, 'rda-frontend');
    content = content.replace(/rda-backend/g, 'rda-backend');
    content = content.replace(/rda-app/g, 'rda-app');
    content = content.replace(/RDA Local/g, 'RDA Local');
    content = content.replace(/RDA API/g, 'RDA API');
    content = content.replace(/RDA/g, 'RDA');
    content = content.replace(/rda/g, 'rda');
    content = content.replace(/Rda/g, 'Rda');

    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      updatedFiles++;
      console.log(`Updated: ${file}`);
    }
  } catch (err) {
    console.error(`Error reading/writing ${file}:`, err.message);
  }
});

console.log(`\nFinished! Updated ${updatedFiles} files.`);
