// Turns your plan into the page and the PDF shown in the Plan tab. It reads
// workout/current-plan.md next to this repo, or sample-plan.md when there is none.
// Run again after the plan changes: npm run plan
import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { marked } from "marked"

const app = resolve(import.meta.dirname, "..")
const out = join(app, "public/plan")
const own = resolve(app, "../../workout/current-plan.md")
const source = existsSync(own) ? own : join(app, "sample-plan.md")
const md = readFileSync(source, "utf8")
mkdirSync(out, { recursive: true })

const slug = (t) =>
  t
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
const body = marked
  .parse(md, { breaks: true })
  // Links to other files on the computer would not work here.
  .replace(/<a href="(?!https?:)[^"]*">(.*?)<\/a>/g, "$1")
  .replace(/<a href/g, '<a target="_blank" rel="noreferrer" href')
  .replace(/<h2>(.*?)<\/h2>/g, (_, t) => `<h2 id="plan-${slug(t)}">${t}</h2>`)
  .replace(/<table>/g, '<div class="wide"><table>')
  .replace(/<\/table>/g, "</table></div>")
  .replace(/<input[^>]*checked[^>]*>/g, "Done: ")
  .replace(/<input[^>]*>/g, "To do: ")

writeFileSync(join(out, "plan.html"), "<!--plan-->\n" + body)

const font = pathToFileURL(
  join(
    app,
    "node_modules/@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2"
  )
)
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>My workout plan</title><style>
@font-face{font-family:Figtree;src:url("${font}");font-weight:300 900}
@page{size:A4;margin:17mm 16mm 18mm;@bottom-left{content:"My workout plan";font:9pt Figtree;color:#62626b}@bottom-right{content:counter(page) " / " counter(pages);font:9pt Figtree;color:#62626b}}
*{box-sizing:border-box}
body{margin:0;font:10.5pt/1.5 Figtree,sans-serif;color:#17171a;-webkit-print-color-adjust:exact}
h1{margin:0 0 5mm;padding:12mm 9mm 10mm;border-radius:6mm;background:linear-gradient(160deg,#fb5f1e,#b82a06);color:#fff;font-size:30pt;font-weight:800;line-height:1.05;letter-spacing:-.03em}
h2{margin:9mm 0 2.5mm;padding-top:3.5mm;border-top:.7mm solid #17171a;font-size:17pt;font-weight:800;line-height:1.2;letter-spacing:-.02em}
h3{margin:6mm 0 1.5mm;font-size:12.5pt;line-height:1.3;color:#bf3a00}
h1,h2,h3{break-after:avoid;break-inside:avoid}
p{margin:0 0 2.5mm}ul,ol{margin:0 0 3mm;padding-left:6mm}li{margin:0 0 1mm}
p,li{orphans:3;widows:3}p:has(+ul),p:has(+ol){break-after:avoid;margin-bottom:1mm}
table{width:100%;margin:1mm 0 4mm;border-collapse:collapse;font-size:9.5pt;line-height:1.4}
th{padding:2mm;background:#17171a;color:#fff;text-align:left;font-weight:700}
td{padding:1.8mm 2mm;border-bottom:.25mm solid #d3d3d9;vertical-align:top}
tr{break-inside:avoid}thead{display:table-header-group}a{color:#bf3a00}
</style><body>${body}</body></html>`

const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p))
if (!browser)
  throw new Error("Chrome or Edge is needed to make the PDF. Set CHROME_PATH.")

const temp = mkdtempSync(join(tmpdir(), "plan-"))
try {
  writeFileSync(join(temp, "plan.html"), page)
  execFileSync(
    browser,
    [
      "--headless=new",
      "--disable-gpu",
      "--allow-file-access-from-files",
      `--user-data-dir=${join(temp, "profile")}`,
      "--no-pdf-header-footer",
      "--generate-pdf-document-outline",
      `--print-to-pdf=${join(out, "plan.pdf")}`,
      pathToFileURL(join(temp, "plan.html")).href,
    ],
    { stdio: "ignore", timeout: 60000 }
  )
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
console.log(`Wrote plan.html and plan.pdf from ${source}`)
