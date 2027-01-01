#!/usr/bin/env node
/*
 * 通过 miniprogram-ci 上传暖语小程序（或生成预览二维码）。
 * 不会保存或打印任何密钥内容；密钥文件路径由 --key 或环境变量 WX_UPLOAD_KEY 指定。
 *
 * 用法：
 *   node scripts/upload-miniprogram.js --key ~/warmreply-upload.key --version 0.3.0 --desc "体验版"
 *   node scripts/upload-miniprogram.js --key ~/warmreply-upload.key --preview --qr dist/preview.jpg
 */
const fs = require("fs");
const os = require("os");
const path = require("path");

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (["preview", "help"].includes(key)) {
        out[key] = true;
      } else {
        out[key] = argv[++i];
      }
    } else {
      out._.push(a);
    }
  }
  return out;
}

function fail(msg) {
  console.error("错误：" + msg);
  process.exit(1);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("用法：node scripts/upload-miniprogram.js --key <上传私钥路径> [--version 0.3.0] [--desc 备注] [--robot 1] [--preview --qr <二维码输出路径>]");
    return;
  }
  const repoRoot = path.resolve(__dirname, "..");
  const projectPath = path.join(repoRoot, "miniprogram");
  const configPath = path.join(projectPath, "project.config.json");
  if (!fs.existsSync(configPath)) fail("找不到 " + configPath);
  const projectConfig = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const appid = projectConfig.appid;
  if (!appid || appid === "touristappid") {
    fail("miniprogram/project.config.json 里还是 touristappid。请先执行：bash scripts/set-miniprogram-appid.sh <你的AppID>");
  }

  const keyPath = path.resolve(args.key || process.env.WX_UPLOAD_KEY || path.join(os.homedir(), "warmreply-upload.key"));
  if (!fs.existsSync(keyPath)) {
    fail("找不到上传私钥文件：" + keyPath + "\n请在微信公众平台「开发管理 → 开发设置 → 小程序代码上传」生成并下载代码上传密钥，保存到该路径（不要提交到仓库）。");
  }
  try {
    const mode = fs.statSync(keyPath).mode & 0o077;
    if (mode !== 0) console.warn("提醒：私钥文件权限较宽，建议执行 chmod 600 " + keyPath);
  } catch (e) {
    /* ignore */
  }

  const ciDir = path.resolve(args["ci-dir"] || process.env.WARMPREPLY_CI_DIR || path.join(os.homedir(), ".warmreply-ci"));
  let ci;
  try {
    ci = require(path.join(ciDir, "node_modules", "miniprogram-ci"));
  } catch (e) {
    fail("没有在 " + ciDir + " 找到 miniprogram-ci，请先执行 bash scripts/upload-miniprogram.sh（会自动安装）");
  }

  const manifestPath = path.join(repoRoot, "extension", "manifest.json");
  let defaultVersion = "0.3.0";
  try {
    defaultVersion = JSON.parse(fs.readFileSync(manifestPath, "utf8")).version || defaultVersion;
  } catch (e) {
    /* ignore */
  }
  const version = args.version || defaultVersion;
  const desc = args.desc || "暖语 WarmReply 体验版";
  const robot = Number(args.robot || 1);

  const project = new ci.Project({
    appid,
    type: "miniProgram",
    projectPath,
    privateKeyPath: keyPath,
    ignores: ["node_modules/**/*", ".git/**/*", "**/*.md"],
  });

  const onProgressUpdate = (info) => {
    if (!info) return;
    if (typeof info === "string") {
      console.log(info);
    } else if (info._msg || info.message || info.status) {
      console.log(info._msg || info.message || info.status);
    }
  };

  if (args.preview) {
    const qr = path.resolve(args.qr || path.join(repoRoot, "dist", "miniprogram-preview.jpg"));
    fs.mkdirSync(path.dirname(qr), { recursive: true });
    console.log("正在生成预览二维码（AppID 已读取自本地 project.config.json）…");
    const res = await ci.preview({
      project,
      desc,
      setting: { useProjectConfig: true },
      qrcodeFormat: "image",
      qrcodeOutputDest: qr,
      onProgressUpdate,
    });
    console.log("预览二维码已生成：" + qr);
    console.log(JSON.stringify(res));
    return;
  }

  console.log("正在上传小程序 version=" + version + "（AppID 已读取自本地 project.config.json）…");
  const result = await ci.upload({
    project,
    version,
    desc,
    setting: { useProjectConfig: true },
    robot,
    onProgressUpdate,
  });
  console.log("上传成功（开发版本）。");
  if (result && result.subPackageInfo) {
    for (const pkg of result.subPackageInfo) {
      console.log("  包 " + pkg.name + "：" + Math.round((pkg.size || 0) / 1024) + " KB");
    }
  }
  console.log("下一步：打开 https://mp.weixin.qq.com → 管理 → 版本管理 → 开发版本 → 点「选为体验版」，再把自己加为体验成员即可在微信里使用。");
}

main().catch((err) => {
  const msg = (err && (err.message || err.errMsg)) || String(err);
  console.error("操作失败：" + msg);
  if (/ip|白名单|whitelist/i.test(msg)) {
    console.error("提示：请到微信公众平台「开发管理 → 开发设置 → 小程序代码上传」把本机公网 IP 加入上传 IP 白名单。");
  }
  if (/private|key|密钥|40001|invalid/i.test(msg)) {
    console.error("提示：请确认上传密钥文件来自当前小程序，且未过期/未被重置。");
  }
  process.exit(1);
});
