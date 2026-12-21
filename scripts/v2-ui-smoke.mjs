import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const artifactDirectory = join(projectDirectory, ".cache", "v2-ui");
const runId = Date.now();
const dataDirectory = join(artifactDirectory, `data-${runId}`);
const profileDirectory = join(artifactDirectory, `chrome-${runId}`);
const appPort = 5200 + Math.floor(Math.random() * 300);
const debugPort = 9600 + Math.floor(Math.random() * 300);
const baseUrl = `http://127.0.0.1:${appPort}`;
const chromePath = [
  process.env.KXZA_CHROME,
  process.env.ProgramFiles && join(process.env.ProgramFiles, "Google", "Chrome", "Application", "chrome.exe"),
  process.env["ProgramFiles(x86)"] && join(process.env["ProgramFiles(x86)"], "Google", "Chrome", "Application", "chrome.exe"),
  process.env["ProgramFiles(x86)"] && join(process.env["ProgramFiles(x86)"], "Microsoft", "Edge", "Application", "msedge.exe"),
].filter(Boolean).find((candidate) => existsSync(candidate));

if (!chromePath) throw new Error("未找到 Chrome 或 Edge，无法执行 V2 浏览器检查。");

await mkdir(artifactDirectory, { recursive: true });
await rm(dataDirectory, { recursive: true, force: true });
await rm(profileDirectory, { recursive: true, force: true });

const server = spawn(process.execPath, [join(projectDirectory, "server.mjs")], {
  cwd: projectDirectory,
  env: {
    ...process.env,
    KXZA_HOST: "127.0.0.1",
    KXZA_PORT: String(appPort),
    KXZA_DATA_DIR: dataDirectory,
    KXZA_SEED_DEMO: "true",
  },
  stdio: "ignore",
  windowsHide: true,
});

const chrome = spawn(chromePath, [
  "--headless=new",
  "--no-first-run",
  "--no-default-browser-check",
  "--no-sandbox",
  "--disable-gpu",
  "--hide-scrollbars",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profileDirectory}`,
  "about:blank",
], { stdio: "ignore", windowsHide: true });

const sleep = (ms) => new Promise((resolveDelay) => setTimeout(resolveDelay, ms));

async function waitForUrl(url, attempts = 80) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {
      // Wait for service startup.
    }
    await sleep(100);
  }
  throw new Error(`服务未就绪：${url}`);
}

let socket;
let commandId = 0;
const pending = new Map();

function command(method, params = {}) {
  return new Promise((resolveCommand, rejectCommand) => {
    const id = ++commandId;
    const timeout = setTimeout(() => {
      pending.delete(id);
      rejectCommand(new Error(`浏览器命令超时：${method}`));
    }, 15000);
    pending.set(id, {
      resolve(value) {
        clearTimeout(timeout);
        resolveCommand(value);
      },
      reject(error) {
        clearTimeout(timeout);
        rejectCommand(error);
      },
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const result = await command("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result?.value;
}

async function waitForExpression(expression, attempts = 120) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      if (await evaluate(expression)) return;
    } catch {
      // Navigation can invalidate context temporarily.
    }
    await sleep(100);
  }
  const state = await evaluate(`({url: location.href, title: document.title, text: document.body.innerText.slice(0, 600)})`);
  throw new Error(`页面条件未满足：${expression}\n${JSON.stringify(state)}`);
}

async function screenshot(name) {
  const result = await command("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(join(artifactDirectory, name), Buffer.from(result.data, "base64"));
}

async function navigate(url) {
  await command("Page.navigate", { url });
  await waitForExpression(`document.readyState === "complete"`);
}

async function loginInBrowser({ entry = "/", role, username, password, home }) {
  await navigate(`${baseUrl}${entry}`);
  await evaluate(`(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("kxza.session");
    history.replaceState(null, "", ${JSON.stringify(entry)});
  })()`);
  await command("Page.reload");
  await waitForExpression(`Boolean(document.querySelector("#captcha-image")?.dataset.captchaId)`);
  const result = await evaluate(`
    (async () => {
      const captcha = (await (await fetch("/api/auth/captcha")).json()).data;
      const svg = atob(captcha.imageDataUri.split(",")[1]);
      const code = [...svg.matchAll(/<text[^>]*>([^<]+)<\\/text>/g)].map((match) => match[1]).join("");
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: ${JSON.stringify(username)},
          password: ${JSON.stringify(password)},
          role: ${JSON.stringify(role)},
          captchaId: captcha.captchaId,
          captchaCode: code
        })
      });
      const payload = await response.json();
      if (payload.code !== 0) throw new Error(payload.message);
      sessionStorage.setItem("kxza.session", JSON.stringify(payload.data));
      history.replaceState(null, "", "#${home}");
      return payload.data.user;
    })()
  `);
  assert.equal(result.role, role);
  await command("Page.reload");
  await waitForExpression(`Boolean(document.querySelector(".app-shell.role-${role}"))`);
  await sleep(350);
}

async function inspectWorkspace(role, expectedNav) {
  const state = await evaluate(`(() => {
    const shell = document.querySelector(".app-shell");
    const bodySize = parseFloat(getComputedStyle(document.body).fontSize);
    const content = document.querySelector(".content");
    const nav = [...document.querySelectorAll(".nav-link")].map((item) => item.innerText.replace(/\\s+/g, " ").trim());
    const overflow = document.documentElement.scrollWidth > innerWidth + 1;
    const radius = [...document.querySelectorAll(".card, .primary-btn, .secondary-btn, .input-shell")]
      .filter((item) => item.getBoundingClientRect().width > 0)
      .map((item) => parseFloat(getComputedStyle(item).borderRadius));
    return {
      shellClass: shell?.className || "",
      hash: location.hash,
      title: document.title,
      nav,
      overflow,
      bodySize,
      contentWidth: content?.getBoundingClientRect().width || 0,
      maxRadius: radius.length ? Math.max(...radius) : 0,
      cardShadow: [...document.querySelectorAll(".card")].map((item) => getComputedStyle(item).boxShadow)
    };
  })()`);
  assert.match(state.shellClass, new RegExp(`role-${role}`));
  assert.equal(state.overflow, false, `${role} 页面出现横向溢出`);
  assert.ok(state.bodySize >= 14, `${role} 正文字号小于 14px`);
  assert.ok(state.maxRadius <= 0.5, `${role} 仍存在圆角组件`);
  for (const label of expectedNav) {
    assert.ok(state.nav.some((item) => item.includes(label)), `${role} 缺少导航：${label}`);
  }
  return state;
}

try {
  await waitForUrl(`${baseUrl}/api/health`);
  await waitForUrl(`http://127.0.0.1:${debugPort}/json/version`);
  const targetResponse = await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, {
    method: "PUT",
    signal: AbortSignal.timeout(10000),
  });
  const target = await targetResponse.json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveSocket, rejectSocket) => {
    socket.onopen = resolveSocket;
    socket.onerror = rejectSocket;
  });
  socket.onmessage = (event) => {
    const payload = JSON.parse(event.data);
    if (!payload.id) return;
    const handler = pending.get(payload.id);
    if (!handler) return;
    pending.delete(payload.id);
    if (payload.error) handler.reject(new Error(payload.error.message));
    else handler.resolve(payload.result);
  };

  await command("Page.enable");
  await command("Runtime.enable");
  await command("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const roleChecks = [
    { role: "leader", username: "manager01", password: "Manager01", home: "leader-dashboard", nav: ["全域态势", "紧急任务"] },
    { role: "intake", username: "intake01", password: "Intake01", home: "ops-dashboard", nav: ["受理审理", "群众上报", "流转工单"] },
    { role: "dispatch", username: "dispatch01", password: "Dispatch01", home: "ops-dashboard", nav: ["整改派遣", "复检与结项", "区域与周期规则"] },
    { role: "pilot", username: "pilot01", password: "Pilot01", home: "field-tasks", nav: ["任务中心", "航线设计", "地图与禁飞区"] },
    { role: "rectifier", username: "rectifier01", password: "Rectify01", home: "field-tasks", nav: ["待整改", "整改反馈", "处置记录"] },
  ];

  const results = {};
  for (const item of roleChecks) {
    await loginInBrowser({ role: item.role, username: item.username, password: item.password, home: item.home });
    results[item.role] = await inspectWorkspace(item.role, item.nav);
    await screenshot(`v2-${item.role}.png`);
  }

  await evaluate(`(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    sessionStorage.removeItem("kxza.session");
  })()`);
  await navigate(`${baseUrl}/citizen?entry=citizen`);
  await waitForExpression(`Boolean(document.querySelector("#captcha-image")?.dataset.captchaId)`);
  const citizenLogin = await evaluate(`({
    roles: [...document.querySelectorAll("[data-login-role]")].map((item) => item.innerText.replace(/\\s+/g, " ").trim()),
    hasRoleSelector: Boolean(document.querySelector(".role-selector")),
    title: document.title
  })`);
  assert.equal(citizenLogin.roles.length, 1);
  assert.match(citizenLogin.roles[0], /群众/);
  await loginInBrowser({
    entry: "/citizen?entry=citizen",
    role: "citizen",
    username: "citizen01",
    password: "Citizen01",
    home: "citizen-new",
  });
  const citizenState = await evaluate(`({
    shell: document.querySelector(".app-shell")?.className || "",
    hasVideoInput: Boolean(document.querySelector('input[accept*="video/mp4"]')),
    categoryOptions: document.querySelector('select[name="category"]')?.options.length || 0,
    nav: [...document.querySelectorAll(".nav-link")].map((item) => item.innerText.trim()),
    bodySize: parseFloat(getComputedStyle(document.body).fontSize),
    overflow: document.documentElement.scrollWidth > innerWidth + 1
  })`);
  assert.match(citizenState.shell, /role-citizen/);
  assert.equal(citizenState.hasVideoInput, true);
  assert.equal(citizenState.categoryOptions, 6);
  assert.equal(citizenState.overflow, false);
  assert.ok(citizenState.bodySize >= 14);
  await screenshot("v2-citizen-report.png");
  results.citizen = citizenState;

  await writeFile(
    join(artifactDirectory, "result.json"),
    JSON.stringify({ passed: true, results }, null, 2),
  );
  console.log(JSON.stringify({ passed: true, roles: Object.keys(results) }, null, 2));
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { server.kill(); } catch {}
}
