const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const repo = process.argv[2] || "135";
if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(repo)) throw Error("Проверьте имя репозитория");
const base = "/" + repo;
const dist = path.join(root, "dist", "pages");
const dest = path.join(root, "docs");
if (!process.argv.includes("--reuse-export")) {
  execFileSync(process.execPath, [
    require.resolve("expo/bin/cli"), "export", "--platform", "web",
    "--output-dir", "dist/pages", "--max-workers", "3"
  ], {
    cwd: root, stdio: "inherit",
    env: { ...process.env, PLANNER_PAGES_PATH: base, CI: "1" }
  });
}
let html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
const entry = html.match(/<script src="([^"]+\.js)"/)?.[1];
if (!entry?.startsWith(base + "/_expo/")) throw Error("Неверный путь к сборке для " + base);
let code = fs.readFileSync(path.join(dist, entry.slice(base.length + 1)), "utf8");
// Make asset references independent of Jekyll's excluded directories.
const media = { ".png": "image/png", ".ttf": "font/ttf", ".jpg": "image/jpeg" };
for (const name of fs.readdirSync(path.join(dist,"assets"),{recursive:true})) {
  const file = path.join(dist, "assets", name);
  const mime = media[path.extname(name)];
  if (!mime || !fs.statSync(file).isFile()) continue;
  const url = "/assets/" + name.replaceAll("\\", "/");
  const data = "data:" + mime + ";base64," + fs.readFileSync(file).toString("base64");
  code = code.replaceAll('"' + base + url + '"', '"' + data + '"')
             .replaceAll('"' + url + '"', '"' + data + '"');
}
if (code.includes("/assets/node_modules/")) throw Error("Есть неперенесённые ресурсы");
fs.mkdirSync(dest, {recursive:true});
fs.writeFileSync(path.join(dest,"app.js"), code);
const revision = require("node:crypto").createHash("sha256").update(code).digest("hex").slice(0,12);
fs.copyFileSync(path.join(root,"assets/icon.png"),path.join(dest,"icon.png"));
fs.writeFileSync(path.join(dest,"manifest.webmanifest"), JSON.stringify({
  name:"135",short_name:"135",lang:"ru",start_url:base+"/",scope:base+"/",
  display:"standalone",theme_color:"#0D1117",background_color:"#0D1117",
  icons:[{src:base+"/icon.png",sizes:"1024x1024",type:"image/png"}]
},null,2));
html = html.replace('lang="en"', 'lang="ru"')
  .replace(entry, base + "/app.js?v=" + revision)
  .replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="'+base+'/icon.png">')
  .replace("</head>", '<meta name="theme-color" content="#0D1117"><link rel="apple-touch-icon" href="'+base+'/icon.png"><link rel="manifest" href="'+base+'/manifest.webmanifest"></head>');
fs.writeFileSync(path.join(dest,"index.html"),html);
fs.writeFileSync(path.join(dest,"404.html"),html);
for(const name of fs.readdirSync(path.join(root,"app"))) {
  if (!/^[a-z]+\.tsx$/.test(name) || name==="index.tsx") continue;
  const sub = path.join(dest,path.basename(name,".tsx"));
  fs.mkdirSync(sub,{recursive:true});
  fs.writeFileSync(path.join(sub,"index.html"),html);
}
console.log("GitHub Pages: docs/ → "+base+"/");
