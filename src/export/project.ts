import { projectSchema, type DioramaProject } from "../model";
import { base64ToBytes, validateGlb } from "./assets";

export async function hashText(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return Array.from(new Uint8Array(digest), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}

function validateProject(input: unknown): DioramaProject {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success)
    throw new Error(
      `Projet éditable incompatible : ${parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join(".")} ${i.message}`)
        .join(" ; ")}`,
    );
  const project = parsed.data;
  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const asset of project.assets) {
    if (ids.has(asset.id) || paths.has(asset.path))
      throw new Error("Projet : famille ou chemin d’asset en doublon.");
    ids.add(asset.id);
    paths.add(asset.path);
    if (asset.data === undefined)
      throw new Error(
        `Projet : asset embarqué absent (${asset.path}). Sauvegardez les modèles dans le projet.`,
      );
    validateGlb(base64ToBytes(asset.data));
  }
  for (const stroke of project.strokes) {
    if (
      stroke.tool === "vegetation" &&
      stroke.action !== "erase" &&
      (!stroke.family || !ids.has(stroke.family))
    )
      throw new Error(
        `Projet : famille végétale absente (${stroke.family ?? "non renseignée"}).`,
      );
    if (stroke.tool === "ground" && stroke.action !== "erase" && !stroke.color)
      throw new Error("Projet : couleur de sol absente.");
    if (
      stroke.tool === "height" &&
      stroke.action === "flatten" &&
      stroke.targetHeight === undefined
    )
      throw new Error("Projet : hauteur cible absente.");
  }
  return project;
}

export function serializeProject(project: DioramaProject): string {
  return JSON.stringify(validateProject(project));
}

export async function parseProject(text: string): Promise<DioramaProject> {
  if (text.length > 220_000_000)
    throw new Error("Projet trop volumineux (limite 220 Mo).");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error("Projet : JSON illisible.");
  }
  const project = validateProject(raw);
  if ((await hashText(project.source.json)) !== project.source.sha256)
    throw new Error(
      "Projet : empreinte SHA-256 de la source incorrecte. Le JSON original a été modifié.",
    );
  return project;
}
