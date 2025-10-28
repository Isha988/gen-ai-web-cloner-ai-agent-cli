import axios from "axios";
import { exec } from "child_process";
import puppeteer from "puppeteer";
import fs from "fs";
import path from "path";

async function getWeatherDetailsByCity(cityname = "") {
  const url = `https://wttr.in/${cityname.toLowerCase()}?format=%C+%t`;
  const { data } = await axios.get(url, { responseType: "text" });
  return `The current weather of ${cityname} is ${data}`;
}

async function executeCommand(cmd = "") {
  return new Promise((res, rej) => {
    exec(cmd, (error, data) => {
      if (error) {
        return res(`Error running command ${error}`);
      } else {
        res(data);
      }
    });
  });
}

async function getGithubUserInfoByUsername(username = "") {
  const url = `https://api.github.com/users/${username.toLowerCase()}`;
  const { data } = await axios.get(url);
  return JSON.stringify({
    login: data.login,
    id: data.id,
    name: data.name,
    location: data.location,
    twitter_username: data.twitter_username,
    public_repos: data.public_repos,
    public_gists: data.public_gists,
    user_view_type: data.user_view_type,
    followers: data.followers,
    following: data.following,
  });
}

export const TOOL_MAP = {
  getWeatherDetailsByCity: getWeatherDetailsByCity,
  getGithubUserInfoByUsername: getGithubUserInfoByUsername,
  executeCommand: executeCommand,
  scrapeWebsite: scrapeWebsite,
  downloadFile: downloadFile,
};

async function scrapeWebsite(url = "") {
  if (!url || !/^https?:\/\//i.test(url)) {
    return "";
  }

  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | undefined;
  try {
    browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    const html = await page.content();
    return html;
  } catch (err: any) {
    return `Scrape failed: ${String(err?.message || err)}`;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

async function downloadFile(fileUrl = "", outDir = "") {
  if (!fileUrl || !/^https?:\/\//i.test(fileUrl)) {
    return JSON.stringify({ error: "Invalid URL. Include http(s)://" });
  }

  const urlObj = new URL(fileUrl);
  const rawName = decodeURIComponent(path.basename(urlObj.pathname));
  let baseName = rawName && rawName !== "/" ? rawName : "file";
  const currentExt = path.extname(baseName);

  try {
    await fs.promises.mkdir(outDir, { recursive: true });
    const { data, headers } = await axios.get<ArrayBuffer>(fileUrl, {
      responseType: "arraybuffer",
      validateStatus: () => true,
    });

    const status = (headers as any)["status"] as number | undefined; // axios doesn't expose here; left for completeness
    if (typeof data === "undefined") {
      return JSON.stringify({ error: "Empty response" });
    }

    const contentType = headers["content-type"] || "";
    const inferredExt = inferExtension(contentType);
    if (!currentExt && inferredExt) {
      baseName = `${baseName}${inferredExt}`;
    }

    const filePath = path.join(outDir, baseName);
    await fs.promises.writeFile(filePath, Buffer.from(data as any));

    return JSON.stringify({
      path: filePath,
      bytes: Buffer.byteLength(Buffer.from(data as any)),
      contentType,
    });
  } catch (err: any) {
    return JSON.stringify({
      error: "Download failed",
      message: String(err?.message || err),
    });
  }
}

function inferExtension(contentType: string): string {
  const ct = contentType.toLowerCase();
  if (ct.includes("text/css")) return ".css";
  if (ct.includes("javascript")) return ".js";
  if (ct.includes("image/jpeg")) return ".jpg";
  if (ct.includes("image/png")) return ".png";
  if (ct.includes("image/gif")) return ".gif";
  if (ct.includes("image/webp")) return ".webp";
  if (ct.includes("image/svg")) return ".svg";
  if (ct.includes("font/woff2")) return ".woff2";
  if (ct.includes("font/woff")) return ".woff";
  if (ct.includes("text/html")) return ".html";
  return "";
}
