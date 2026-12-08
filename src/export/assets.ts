/** A bundle must never depend on a GLTF loader fetching a remote sidecar. */
export function validateGlb(bytes: Uint8Array): void {
  if (bytes.byteLength < 20)
    throw new Error("GLB invalide : fichier trop court.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    view.getUint32(0, true) !== 0x46546c67 ||
    view.getUint32(4, true) !== 2 ||
    view.getUint32(8, true) !== bytes.length
  ) {
    throw new Error("GLB invalide : en-tête glTF 2.0 attendu.");
  }
  let offset = 12;
  let json: Record<string, unknown> | undefined;
  let binaryLength = 0;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length)
      throw new Error("GLB invalide : chunk tronqué.");
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    if (length % 4 || offset + 8 + length > bytes.length)
      throw new Error("GLB invalide : taille de chunk.");
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) {
      if (json || offset !== 12)
        throw new Error("GLB invalide : chunk JSON inattendu.");
      try {
        json = JSON.parse(new TextDecoder().decode(chunk).trim());
      } catch {
        throw new Error("GLB invalide : JSON illisible.");
      }
    } else if (type === 0x004e4942) binaryLength += length;
    offset += 8 + length;
  }
  if (
    !json ||
    (json.asset as { version?: string } | undefined)?.version !== "2.0"
  )
    throw new Error("GLB invalide : métadonnées glTF 2.0 absentes.");
  const extensions = json.extensionsRequired;
  if (
    Array.isArray(extensions) &&
    extensions.some((name) =>
      [
        "KHR_draco_mesh_compression",
        "EXT_meshopt_compression",
        "KHR_texture_basisu",
      ].includes(String(name)),
    )
  ) {
    throw new Error(
      "GLB incompatible : compression Draco/Meshopt/KTX2. Exportez un GLB sans compression nécessitant un décodeur externe.",
    );
  }
  for (const section of ["buffers", "images"] as const) {
    const resources = json[section];
    if (resources !== undefined && !Array.isArray(resources))
      throw new Error(`GLB invalide : ${section}.`);
    for (const resource of (resources ?? []) as Array<{
      uri?: unknown;
      byteLength?: unknown;
    }>) {
      if (
        resource.uri !== undefined &&
        (typeof resource.uri !== "string" ||
          !/^data:[^,]*;base64,[a-zA-Z0-9+/=\s]+$/.test(resource.uri))
      ) {
        throw new Error(
          "GLB non autonome : ressource externe interdite. Intégrez buffers et textures dans le GLB.",
        );
      }
      if (
        section === "buffers" &&
        resource.uri === undefined &&
        (typeof resource.byteLength !== "number" ||
          resource.byteLength < 0 ||
          resource.byteLength > binaryLength)
      ) {
        throw new Error("GLB invalide : buffer binaire absent ou tronqué.");
      }
    }
  }
}

export function bytesToBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
}

export function base64ToBytes(value: string): Uint8Array {
  if (
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      value,
    )
  )
    throw new Error("Asset : encodage base64 invalide.");
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
