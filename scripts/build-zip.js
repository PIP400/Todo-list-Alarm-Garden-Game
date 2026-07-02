import fs from "fs";
import path from "path";
import JSZip from "jszip";

const zip = new JSZip();

// Helper to recursively read directory and add to JSZip
function addDirectoryToZip(zipFolder, dirPath) {
  if (!fs.existsSync(dirPath)) return;
  const items = fs.readdirSync(dirPath);
  for (const item of items) {
    const fullPath = path.join(dirPath, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      // Ignore node_modules, .git, and dist
      if (item === "node_modules" || item === ".git" || item === "dist") continue;
      const subFolder = zipFolder.folder(item);
      addDirectoryToZip(subFolder, fullPath);
    } else {
      const content = fs.readFileSync(fullPath);
      zipFolder.file(item, content);
    }
  }
}

// Add the root files
const filesToInclude = [
  "package.json",
  "vite.config.ts",
  "tsconfig.json",
  "index.html",
  ".gitignore",
  ".env.example"
];

for (const file of filesToInclude) {
  if (fs.existsSync(file)) {
    zip.file(file, fs.readFileSync(file));
  }
}

// Add directories
addDirectoryToZip(zip.folder("src"), "src");
addDirectoryToZip(zip.folder("public"), "public");

// Let's check if the 'dist' directory exists (built by vite). If it does, let's include it so they have pre-compiled HTML/JS/CSS!
if (fs.existsSync("dist")) {
  addDirectoryToZip(zip.folder("dist-compiled-html"), "dist");
}

// Generate the ZIP file
console.log("Generating project-source.zip...");
zip.generateAsync({ type: "nodebuffer" }).then((content) => {
  // Ensure public directory exists
  if (!fs.existsSync("public")) {
    fs.mkdirSync("public");
  }
  fs.writeFileSync("public/project-source.zip", content);
  console.log("Successfully created public/project-source.zip!");
}).catch((err) => {
  console.error("Failed to generate zip:", err);
});
