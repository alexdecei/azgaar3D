import { test, expect, type Page } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { PerspectiveCamera, Vector3 } from "three";
import { importSceneBundle } from "../../src/export/bundle";
import type { SceneBundle } from "../../src/model";
import { heightAt, RegionIndex } from "../../src/viewer/spatial";

const captures = path.resolve("docs/captures");
const fingerprint = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
async function renderedInstances(page: Page) {
  const source = await (
    await page.request.get("/src/viewer/WorldDioramaViewer.tsx")
  ).text();
  const url = source.match(/from "([^"]*@react-three_fiber[^"\n]*)"/)?.[1];
  if (!url) throw new Error("R3F debug export not found in development module");
  return page.evaluate(async (url) => {
    const { _roots } = await import(url);
    const root = Array.from(_roots.values())[0] as any;
    const result: Record<
      string,
      { count: number; first: number[]; version: number }
    > = {};
    root?.store.getState().scene.traverse((o: any) => {
      if (o.isGroup && o.name.startsWith("asset:")) {
        const mesh = o.children.find((m: any) => m.isInstancedMesh);
        if (mesh)
          result[o.name.slice(6)] = {
            count: mesh.count,
            first: Array.from(mesh.instanceMatrix.array.slice(12, 15)),
            version: mesh.instanceMatrix.version,
          };
      }
    });
    return result;
  }, url);
}
async function expectRenderedPlacements(page: Page, scene: SceneBundle) {
  const used = [...new Set(scene.props.map((p) => p.assetId))].sort();
  await expect
    .poll(async () => Object.keys(await renderedInstances(page)).sort())
    .toEqual(used);
  const rendered = await renderedInstances(page);
  for (const id of used) {
    const props = scene.props.filter((p) => p.assetId === id);
    expect(rendered[id].count).toBe(props.length);
    expect(rendered[id].version).toBeGreaterThan(0);
    for (let k = 0; k < 3; k++)
      expect(rendered[id].first[k]).toBeCloseTo(props[0].position[k], 4);
  }
}
async function ready(page: Page) {
  await page.goto("/");
  await expect(page.locator(".loading-overlay")).toBeHidden({
    timeout: 120000,
  });
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.locator(".scene-stats")).toContainText(/\d+k triangles/);
}
async function exportScene(page: Page, name: string) {
  const wait = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exporter la scène", exact: true })
    .click();
  const download = await wait;
  const file = test.info().outputPath(name + ".zip");
  await download.saveAs(file);
  await expect(page.locator(".loading-overlay")).toBeHidden();
  return { file, ...importSceneBundle(new Uint8Array(await readFile(file))) };
}
function canvasPoint(
  scene: SceneBundle,
  uv: { u: number; v: number },
  viewport: { width: number; height: number },
  bounds?: { x: number; y: number; width: number; height: number },
) {
  const top = bounds?.y ?? 76,
    left = bounds?.x ?? 0,
    width = bounds?.width ?? viewport.width,
    height = bounds?.height ?? viewport.height - top - 35,
    camera = new PerspectiveCamera(39, width / height, 0.1, 600);
  camera.position.set(...scene.manifest.cameraDefaults.position);
  camera.lookAt(new Vector3(...scene.manifest.cameraDefaults.target));
  camera.updateMatrixWorld();
  const t = scene.terrain,
    p = new Vector3(
      (uv.u - 0.5) * t.width,
      heightAt(t, uv.u, uv.v),
      (uv.v - 0.5) * t.depth,
    ).project(camera);
  return {
    x: left + ((p.x + 1) * width) / 2,
    y: top + ((1 - p.y) * height) / 2,
  };
}
function paintPosition(scene: SceneBundle) {
  const t = scene.terrain,
    index = new RegionIndex(scene.regions);
  for (let z = Math.floor(t.nz * 0.56); z < t.nz * 0.8; z++)
    for (let x = Math.floor(t.nx * 0.57); x < t.nx * 0.75; x++) {
      const i = z * t.nx + x,
        uv = { u: x / (t.nx - 1), v: z / (t.nz - 1) },
        region = index.find(uv.u, uv.v);
      if (
        region &&
        region.sourceId !== "0" &&
        t.land[i] &&
        t.land[i - 2] &&
        t.land[i + 2] &&
        t.land[i - t.nx * 2] &&
        t.land[i + t.nx * 2]
      )
        return uv;
    }
  throw new Error("No inland paint target");
}
async function stroke(page: Page, p: { x: number; y: number }) {
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  await page.mouse.move(p.x + 45, p.y + 12, { steps: 5 });
  await page.mouse.up();
}

test("first render, global and detail reference captures", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await mkdir(captures, { recursive: true });
  await ready(page);
  const initial = await exportScene(page, "render-proof");
  await expectRenderedPlacements(page, initial.scene);
  await page.screenshot({
    path: path.join(captures, "qa-global.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Vue rapprochée", exact: true })
    .click();
  await page.waitForTimeout(1800);
  await page.screenshot({
    path: path.join(captures, "qa-detail.png"),
    fullPage: true,
  });
  // A photographic bookmark for the actual source terrain around a rock accent.
  // Only the camera moves: no placements, terrain or editor state are injected.
  const rock = initial.scene.props.find(
    (p) =>
      initial.scene.manifest.assets.find((a) => a.id === p.assetId)
        ?.category === "rock",
  );
  if (rock) {
    const [x, y, z] = rock.position,
      t = initial.scene.terrain,
      camera = [
        x + 3,
        Math.max(
          y + 4,
          heightAt(t, (x + 3) / t.width + 0.5, (z + 5) / t.depth + 0.5) + 2,
        ),
        z + 5,
      ],
      target = [x, y + 0.2, z];
    const source = await (
        await page.request.get("/src/viewer/WorldDioramaViewer.tsx")
      ).text(),
      url = source.match(/from "([^"]*@react-three_fiber[^"\n]*)"/)![1];
    await page.evaluate(
      async ({ url, camera, target }) => {
        const { _roots } = await import(url);
        const state = (Array.from(_roots.values())[0] as any).store.getState();
        state.camera.position.set(...camera);
        state.controls.target.set(...target);
        state.controls.update();
        state.invalidate();
      },
      { url, camera, target },
    );
    await page.waitForTimeout(900);
    await page.screenshot({
      path: path.join(captures, "qa-rock.png"),
      fullPage: true,
    });
  }
  await page
    .getByRole("button", { name: "Galerie des modèles", exact: true })
    .click();
  await page.waitForTimeout(1200);
  await expect
    .poll(async () => Object.keys(await renderedInstances(page)).length)
    .toBe(await page.locator(".asset-casting-label").count());
  for (const state of Object.values(await renderedInstances(page))) {
    expect(Math.abs(state.first[0])).toBeLessThan(13);
    expect(Math.abs(state.first[2])).toBeLessThan(9.5);
    expect(state.first[1]).toBeCloseTo(0, 5);
  }
  await page.screenshot({
    path: path.join(captures, "qa-assets.png"),
    fullPage: true,
  });
  await writeFile(
    test.info().outputPath("browser-errors.json"),
    JSON.stringify(errors, null, 2),
  );
  expect(errors).toEqual([]);
});

test("custom GLB family, unapplied settings and compact layout", async ({
  page,
}) => {
  await ready(page);
  const original = await exportScene(page, "before-custom");
  const uv = paintPosition(original.scene),
    point = canvasPoint(original.scene, uv, { width: 1440, height: 1000 });
  await page
    .getByRole("button", { name: "Réglages du monde", exact: true })
    .click();
  await page.getByLabel("Amplitude du relief", { exact: true }).press("Home");
  await page
    .getByLabel("Amplitude du relief", { exact: true })
    .press("ArrowRight");
  // A draft must never leak into the saved project or the currently displayed scene.
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sauvegarder", exact: true }).click();
  const saved = await waiting;
  const file = test.info().outputPath("draft.azd");
  await saved.saveAs(file);
  const project = JSON.parse(await readFile(file, "utf8"));
  expect(project.parameters.verticalScale).toBe(
    original.scene.manifest.bounds.verticalScale,
  );
  await page
    .getByRole("button", { name: "Fermer les réglages", exact: true })
    .click();
  await page.getByRole("button", { name: "Éditer", exact: true }).click();
  await page
    .getByRole("button", { name: "Ajouter un modèle GLB", exact: true })
    .click();
  await page
    .locator("input[name=model]")
    .setInputFiles("public/assets/kaykit/Tree_1_A_Color1.glb");
  await page.locator("input[name=label]").fill("Arbre importé");
  await page.locator("input[name=author]").fill("Kay Lousberg");
  await page.locator("input[name=license]").fill("CC0-1.0");
  await page
    .getByRole("button", { name: "Importer et prévisualiser", exact: true })
    .click();
  await expect(page.locator(".modal")).toHaveCount(0);
  await expect(page.locator(".asset-casting-label")).toHaveCount(15);
  await expect
    .poll(async () => Object.keys(await renderedInstances(page)).length)
    .toBe(15);
  await page.getByRole("button", { name: "Vue globale", exact: true }).click();
  await page
    .getByRole("button", { name: "Arbre importé", exact: true })
    .click();
  await stroke(page, point);
  await page
    .getByRole("button", { name: "Réglages du monde", exact: true })
    .click();
  await page.getByLabel("Présence des bosquets", { exact: true }).press("Home");
  await page.getByLabel("Échelle des arbres", { exact: true }).press("End");
  await page
    .getByRole("button", { name: "Appliquer l’interprétation", exact: true })
    .click();
  const after = await exportScene(page, "with-custom");
  expect(
    after.scene.manifest.assets.some((a) => a.label === "Arbre importé"),
  ).toBe(true);
  const customId = after.scene.manifest.assets.find(
    (a) => a.label === "Arbre importé",
  )!.id;
  expect(
    after.scene.props
      .filter((p) => p.assetId === customId)
      .every((p) => p.scale === 2),
  ).toBe(true);
  expect(fingerprint(after.scene.regions)).toBe(
    fingerprint(original.scene.regions),
  );
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: path.join(captures, "qa-compact.png"),
    fullPage: true,
  });
});

test("real painting, history, project reload and independent baked reader", async ({
  page,
  context,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await ready(page);
  const original = await exportScene(page, "original");
  await expectRenderedPlacements(page, original.scene);
  const uv = paintPosition(original.scene),
    p = canvasPoint(original.scene, uv, { width: 1440, height: 1000 });
  const expectedRegion = new RegionIndex(original.scene.regions).find(
    uv.u,
    uv.v,
  )!.sourceId;
  await page.mouse.click(p.x, p.y);
  await expect(page.locator(".selection-panel")).toContainText(
    `ID source · ${expectedRegion}`,
  );
  await page.getByRole("button", { name: "Éditer", exact: true }).click();
  await page.getByRole("button", { name: "Sol", exact: true }).click();
  await page.getByRole("button", { name: "Terre ocre", exact: true }).click();
  await stroke(page, p);
  await expect(page.locator(".panel-heading")).toContainText("1 retouche");
  const ground = await exportScene(page, "ground");
  console.log("Ground stroke exported");
  expect(fingerprint(ground.scene.terrain.colors)).not.toBe(
    fingerprint(original.scene.terrain.colors),
  );
  expect(fingerprint(ground.scene.terrain.heights)).toBe(
    fingerprint(original.scene.terrain.heights),
  );
  expect(fingerprint(ground.scene.regions)).toBe(
    fingerprint(original.scene.regions),
  );
  await page.keyboard.press("Control+z");
  await expect(page.locator(".panel-heading")).toContainText("0 retouche");
  const undone = await exportScene(page, "undone");
  expect(fingerprint(undone.scene)).toBe(fingerprint(original.scene));
  await page.keyboard.press("Control+Shift+z");
  await expect(page.locator(".panel-heading")).toContainText("1 retouche");
  const redone = await exportScene(page, "redone");
  expect(fingerprint(redone.scene)).toBe(fingerprint(ground.scene));
  console.log("Undo/redo verified");
  await page.getByRole("button", { name: "Végétation", exact: true }).click();
  await page
    .getByRole("button", { name: "Feuillu étalé", exact: true })
    .click();
  await stroke(page, p);
  await expect(page.locator(".panel-heading")).toContainText("2 retouches");
  await page.getByRole("button", { name: "Relief", exact: true }).click();
  await page.getByRole("button", { name: "Rehausser", exact: true }).click();
  await stroke(page, p);
  await expect(page.locator(".panel-heading")).toContainText("3 retouches");
  const edited = await exportScene(page, "edited");
  await expectRenderedPlacements(page, edited.scene);
  expect(fingerprint(edited.scene.terrain.heights)).not.toBe(
    fingerprint(original.scene.terrain.heights),
  );
  expect(fingerprint(edited.scene.props)).not.toBe(
    fingerprint(original.scene.props),
  );
  expect(fingerprint(edited.scene.regions)).toBe(
    fingerprint(original.scene.regions),
  );
  expect(fingerprint(edited.scene.terrain.regionMask)).toBe(
    fingerprint(original.scene.terrain.regionMask),
  );
  console.log("Three tools verified");
  await page.mouse.move(p.x, p.y);
  await page.keyboard.down("Space");
  await stroke(page, p);
  await page.keyboard.up("Space");
  await expect(page.locator(".panel-heading")).toContainText("3 retouches");
  await page.getByRole("button", { name: "Vue globale", exact: true }).click();
  await page.screenshot({
    path: path.join(captures, "qa-edited.png"),
    fullPage: true,
  });
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: "Sauvegarder", exact: true }).click();
  const projectDownload = await waiting,
    projectFile = test.info().outputPath("edited.azd");
  await projectDownload.saveAs(projectFile);
  const project = JSON.parse(await readFile(projectFile, "utf8"));
  expect(project.historyCursor).toBe(3);
  expect(project.strokes).toHaveLength(3);
  expect(project.assets.every((a: { data?: string }) => a.data)).toBe(true);
  await page
    .locator('input[accept=".json,.azd,.zip"]')
    .setInputFiles(projectFile);
  await expect(page.locator(".loading-overlay")).toBeHidden({
    timeout: 120000,
  });
  const reloaded = await exportScene(page, "reloaded");
  expect(fingerprint(reloaded.scene)).toBe(fingerprint(edited.scene));
  await page.keyboard.press("Control+z");
  await expect(page.locator(".panel-heading")).toContainText("2 retouches");
  const undoReload = await exportScene(page, "undo-reload");
  expect(fingerprint(undoReload.scene.terrain.heights)).toBe(
    fingerprint(original.scene.terrain.heights),
  );
  console.log("Project reload and editable history verified");
  const reader = await context.newPage();
  reader.on("pageerror", (e) => errors.push(e.message));
  const requests: string[] = [];
  reader.on("request", (r) => requests.push(r.url()));
  await reader.goto("http://127.0.0.1:5174");
  await reader.getByLabel("Ouvrir SceneBundle").setInputFiles(edited.file);
  await expect(reader.locator("canvas")).toBeVisible({ timeout: 120000 });
  await expect(reader.getByRole("alert")).toHaveCount(0);
  await reader.waitForTimeout(2500);
  await reader.screenshot({
    path: path.join(captures, "qa-independent-reader.png"),
    fullPage: true,
  });
  expect(
    requests.some((url) => /sample-source|parser|generate|editor\//.test(url)),
  ).toBe(false);
  const readerBounds = await reader.locator("canvas").boundingBox();
  expect(readerBounds).toBeTruthy();
  const rp = canvasPoint(
    edited.scene,
    uv,
    { width: 1440, height: 1000 },
    readerBounds!,
  );
  await reader.mouse.click(rp.x, rp.y);
  await expect(reader.getByTestId("region-status")).toContainText(
    `ID ${expectedRegion}`,
  );
  for (let i = 0; i < 3; i++) {
    await reader
      .getByRole("button", { name: "Démonter la vue", exact: true })
      .click();
    await expect(reader.locator("canvas")).toHaveCount(0);
    await reader
      .getByRole("button", { name: "Remonter la vue", exact: true })
      .click();
    await expect(reader.locator("canvas")).toBeVisible();
  }
  await reader.close();
  await page.locator('input[accept=".json,.azd,.zip"]').setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("alert")).toContainText("Full");
  await expect(page.locator(".top-center")).toContainText("Mundokaï3");
  expect(errors).toEqual([]);
});
