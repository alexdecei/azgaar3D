import { copyFile, mkdir, readdir } from "node:fs/promises";
await mkdir("public", { recursive: true });
const source = (await readdir("reference")).find((f) =>
  f.toLowerCase().endsWith(".json"),
);
if (source) {
  await copyFile("reference/" + source, "public/sample-source.json");
  console.log("Exemple local : " + source);
}
