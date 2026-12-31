// Remakes website/public/media from the app's real screens: npm run media
// Needs Microsoft Edge and ffmpeg. "npm run media -- 13" only draws the film's 13th second, to look at.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const OUT = "website/public/media";
const FPS = 30;
const PORT = 9444;
const PAGES = 3;

const work = mkdtempSync(join(tmpdir(), "staygreen-media-"));
const frames = join(work, "frames");
mkdirSync(frames);
mkdirSync(OUT, { recursive: true });

// A file saved meanwhile must not reload the page in the middle of the film.
const server = await createServer({
  server: { port: 1430, strictPort: true, hmr: false, watch: null },
  logLevel: "error",
});
await server.listen();
const edge = spawn(EDGE, [
  "--headless=new",
  // Otherwise Edge signs in with the Windows account, and its welcome dialog stops the drawing.
  "--allow-browser-signin=false",
  "--disable-sync",
  "--disable-features=msImplicitSignin",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${join(work, "edge")}`,
  "--hide-scrollbars",
  "--no-first-run",
  "about:blank",
]);

async function browserAddress() {
  for (let tries = 0; tries < 60; tries++) {
    try {
      return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error("Edge didn't start");
}

/** Opens a line to the browser or to one page, and gives the function that sends it commands. */
async function connect(address) {
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve);
    socket.addEventListener("error", reject);
  });
  const waiting = new Map();
  let last = 0;
  socket.addEventListener("message", ({ data }) => {
    const answer = JSON.parse(data);
    waiting.get(answer.id)?.(answer);
    waiting.delete(answer.id);
  });
  return async (method, params = {}) => {
    const answer = await new Promise((resolve) => {
      waiting.set(++last, resolve);
      socket.send(JSON.stringify({ id: last, method, params }));
    });
    if (answer.error) throw new Error(`${method}: ${answer.error.message}`);
    return answer.result;
  };
}

async function openPage() {
  // A window of its own: a tab behind another one stops drawing.
  const { targetId } = await browser("Target.createTarget", { url: "about:blank", newWindow: true });
  const send = await connect(`ws://127.0.0.1:${PORT}/devtools/page/${targetId}`);
  const run = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const size = (width, height, deviceScaleFactor) =>
    send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: false });
  const dark = (on) =>
    send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: on ? "dark" : "light" }],
    });
  const shot = async (file, format = "png") => {
    const { data } = await send("Page.captureScreenshot", { format, ...(format === "jpeg" && { quality: 95 }) });
    writeFileSync(file, Buffer.from(data, "base64"));
  };
  await send("Page.navigate", { url: "http://localhost:1430/scripts/media/stage.html" });
  while (!(await run("Boolean(window.stage)").catch(() => false))) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return { run, size, dark, shot };
}

async function drawFrame(page, t, file, format) {
  await page.dark(await page.run(`stage.isDark(${t})`));
  await page.run(`stage.frame(${t})`);
  await page.shot(file, format);
}

let browser;
try {
  browser = await connect(await browserAddress());
  const first = await openPage();
  const only = process.argv[2];
  if (only !== undefined) {
    await first.size(1280, 720, 1);
    for (const t of process.argv.slice(2)) await drawFrame(first, Number(t), join(OUT, `look-${t}.png`));
  } else {
    await first.size(380, 440, 3);
    for (const view of ["home", "settings"]) {
      for (const theme of ["light", "dark"]) {
        await first.dark(theme === "dark");
        await first.run(`stage.still("${view}")`);
        await first.shot(join(OUT, `${view}-${theme}.png`));
      }
    }
    await first.dark(false);
    await first.size(1280, 640, 2);
    await first.run("stage.hero()");
    await first.shot(join(OUT, "hero.png"));

    const count = Math.round((await first.run("stage.length")) * FPS);
    const pages = [first, ...(await Promise.all(Array.from({ length: PAGES - 1 }, openPage)))];
    await Promise.all(
      pages.map(async (page, own) => {
        await page.size(1280, 720, 1.5);
        for (let frame = own; frame < count; frame += PAGES) {
          await drawFrame(page, frame / FPS, join(frames, `${String(frame).padStart(4, "0")}.jpg`), "jpeg");
        }
      }),
    );

    copyFileSync(join(frames, `${String(8.5 * FPS).padStart(4, "0")}.jpg`), join(OUT, "how-to.jpg"));
    const ffmpeg = (...args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
    const input = ["-framerate", String(FPS), "-i", join(frames, "%04d.jpg")];
    const video = ["-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart"];
    ffmpeg(...input, ...video, join(OUT, "how-to.mp4"));
    // GitHub plays no video inside a readme, so it gets a moving picture.
    const picture = ["-c:v", "libwebp_anim", "-quality", "72", "-compression_level", "6", "-loop", "0"];
    ffmpeg(...input, "-vf", "fps=15,scale=960:-1:flags=lanczos", ...picture, join(OUT, "how-to.webp"));
  }
} finally {
  edge.kill();
  await server.close();
  await new Promise((resolve) => setTimeout(resolve, 500));
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
