import { chromium, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:5173");
  await expect(page.locator(".loading-overlay")).toBeHidden({ timeout: 120000 });
  await page.locator('input[accept=".json,.azd,.zip"]').setInputFiles("art-comparisons/G2/variant-b.scene.zip");
  await expect(page.locator(".loading-overlay")).toBeHidden({ timeout: 120000 });
  await expect(page.locator("canvas")).toBeVisible();
  await page.getByRole("button", { name: "Vue rapprochée", exact: true }).click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: "art-comparisons/G2/b-studio-detail.png" });
  const bounds = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.wheel(0, -180);
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Vue globale", exact: true }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: "art-comparisons/G2/b-studio-global.png" });
  await expect(page.getByRole("alert")).toHaveCount(0);
  if (errors.length) throw new Error(errors.join("\n"));
  await writeFile("art-comparisons/G2/navigation-check.json", JSON.stringify({ result: "pass", fixture: "variant-b.scene.zip", checks: ["studio import", "detail bookmark", "wheel zoom", "return global", "no pageerrors"], errors }, null, 2));
  console.log("Dense B: studio import, detail, zoom and global passed");
} finally { await browser.close(); }
