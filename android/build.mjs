// Builds the phone app: npm run phone (from tracker/app). Needs Java 17+ and the two
// Android packages in .sdk. The signing folder must be kept: without it, a new version
// cannot replace the installed one.
import { execFileSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { join, relative } from "node:path"

const here = import.meta.dirname
const app = join(here, "../app")
const out = join(here, "build")
const tools = join(here, ".sdk/tools/android-16")
const jar = join(here, ".sdk/platform/android-36/android.jar")
const run = (file, args, cwd = here) => execFileSync(file, args, { cwd, stdio: ["ignore", "inherit", "inherit"] })
const exe = (name) => join(tools, `${name}.exe`)

if (!existsSync(join(app, "dist/plan/plan.pdf"))) throw new Error("Run npm run plan and npm run build first.")
rmSync(out, { recursive: true, force: true })
for (const d of ["assets/www", "classes", "dex"]) mkdirSync(join(out, d), { recursive: true })
cpSync(join(app, "dist"), join(out, "assets/www"), { recursive: true })

const version = new Date().toISOString().slice(0, 10).replaceAll("-", ".")
run(exe("aapt2"), ["compile", "--dir", "res", "-o", join(out, "res.zip")])
run(exe("aapt2"), ["link", "-I", jar, "--manifest", "AndroidManifest.xml",
  "--min-sdk-version", "26", "--target-sdk-version", "36",
  "--version-code", String(Math.floor(Date.now() / 60000)), "--version-name", version,
  "-o", join(out, "raw.apk"), join(out, "res.zip")])

const src = join(here, "java/app/gymtracker/personal")
run("javac", ["-source", "17", "-target", "17", "-Xlint:-options", "-XDstringConcat=inline", "-encoding", "UTF-8",
  "-classpath", jar, "-d", join(out, "classes"), ...readdirSync(src).map((f) => join(src, f))])
const made = join(out, "classes/app/gymtracker/personal")
run("java", ["-cp", join(tools, "lib/d8.jar"), "com.android.tools.r8.D8", "--release", "--min-api", "26",
  "--lib", jar, "--output", join(out, "dex"), ...readdirSync(made).map((f) => join(made, f))])
run(exe("aapt"), ["add", "../raw.apk", "classes.dex"], join(out, "dex"))
// aapt2 on Windows writes asset names with backslashes, which Android cannot find.
const assets = readdirSync(join(out, "assets"), { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => relative(out, join(f.parentPath, f.name)).replaceAll("\\", "/"))
run(exe("aapt"), ["add", "raw.apk", ...assets], out)
const names = execFileSync(exe("aapt"), ["list", join(out, "raw.apk")], { encoding: "utf8" })
if (names.includes("\\") || !names.includes("assets/www/index.html")) throw new Error("The screens were not packed correctly.")
run(exe("zipalign"), ["-f", "4", join(out, "raw.apk"), join(out, "aligned.apk")])

const key = join(here, "signing/key.p12")
const pass = join(here, "signing/password.txt")
if (!existsSync(key)) {
  mkdirSync(join(here, "signing"), { recursive: true })
  writeFileSync(pass, randomBytes(24).toString("hex"))
  run("keytool", ["-genkeypair", "-keystore", key, "-storetype", "PKCS12", "-storepass:file", pass, "-alias", "gym",
    "-keyalg", "RSA", "-keysize", "4096", "-validity", "10950", "-dname", "CN=Gym tracker"])
}
const apk = join(here, "gym-tracker.apk")
run("java", ["-jar", join(tools, "lib/apksigner.jar"), "sign", "--ks", key, "--ks-pass", `file:${pass}`,
  "--ks-key-alias", "gym", "--v4-signing-enabled", "false", "--out", apk, join(out, "aligned.apk")])
console.log("Built", apk, version)
