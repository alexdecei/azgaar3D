import { BIOMES } from "../../src/biomes";
import { useState, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import { WorldDioramaViewer } from "../../src/viewer/WorldDioramaViewer";
import { importSceneBundle } from "../../src/export/bundle";
import type { AssetFiles, SceneBundle } from "../../src/model";
import "./style.css";

function Reader() {
  const [loaded, setLoaded] = useState<{
    scene: SceneBundle;
    files: AssetFiles;
  } | null>(null);
  const [mounted, setMounted] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [poi, setPoi] = useState<{ id: string; kind: "burg" | "marker" } | null>(null);
  const [viewKey,setViewKey]=useState(0);
  const [view,setView]=useState<"world"|"west"|undefined>(undefined);
  const [mountId, setMountId] = useState(0);
  async function open(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const value = importSceneBundle(new Uint8Array(await file.arrayBuffer()));
      setLoaded(value);setView(undefined);
      setMounted(true);
      setMountId((n) => n + 1);
      setSelected(null);
      setHovered(null);
      setPoi(null);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
    event.target.value = "";
  }
  const label = loaded?.scene.manifest.regionCatalog.find(
    (r) => r.sourceId === (hovered ?? selected),
  )?.label;
  const selectedRegion = loaded?.scene.manifest.regionCatalog.find(r => r.sourceId === selected), zone = loaded?.scene.manifest.style?.biomeZones?.find(z => z.stateId === selected);
  return (
    <main>
      <header>
        <div>
          <span className="eyebrow">ATLAS / LECTEUR AUTONOME</span>
          <h1>{loaded?.scene.manifest.name ?? "Ouvrir un monde"}</h1>
        </div>
        <div className="actions">
          <label className="button">
            Ouvrir SceneBundle
            <input
              aria-label="Ouvrir SceneBundle"
              type="file"
              accept=".zip"
              onChange={open}
            />
          </label>
          {loaded?.scene.manifest.cameraFocus && <><button onClick={()=>{setView("west");setViewKey(k=>k+1);}}>Continent ouest</button><button onClick={()=>{setView("world");setViewKey(k=>k+1);}}>Vue mondiale</button></>}
          {loaded && (
            <button
              onClick={() => {
                setMounted((v) => !v);
                setMountId((n) => n + 1);
              }}
            >
              {mounted ? "Démonter la vue" : "Remonter la vue"}
            </button>
          )}
        </div>
      </header>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <section className="viewport" aria-label="Visualisation du SceneBundle" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--pointer-x",`${e.clientX-r.left+16}px`);e.currentTarget.style.setProperty("--pointer-y",`${e.clientY-r.top+18}px`);}} onPointerLeave={()=>setHovered(null)}>
        {loaded && mounted ? (
          <WorldDioramaViewer
            key={mountId}
            scene={loaded.scene}
            view={view}
            viewKey={viewKey}
            assetFiles={loaded.files}
            selectedRegionId={selected}
            hoveredRegionId={hovered}
            onRegionHover={setHovered}
            onRegionSelect={id=>{setSelected(id);setPoi(null);}}
            onPoiSelect={(id, kind) => setPoi({ id, kind: kind ?? "burg" })}
          />
        ) : (
          <div className="empty">
            <span>◇</span>
            <h2>{loaded ? "Vue démontée" : "Votre diorama, simplement."}</h2>
            <p>
              {loaded
                ? "Remontez la vue pour vérifier son cycle de vie."
                : "Chargez le ZIP exporté depuis le studio. Tous les assets sont contenus dans le fichier."}
            </p>
          </div>
        )}
        {hovered && hovered !== selected && label && <div className="region-hover-label" data-testid="state-hover-name">{label}</div>}
        {selectedRegion && <aside className="reader-selection" data-testid="state-selection"><button aria-label="Désélectionner l’état" onClick={()=>setSelected(null)}>×</button><strong>{selectedRegion.label}</strong>{zone&&<span>{zone.summary ?? BIOMES[zone.biome].label}</span>}</aside>}
      </section>
      <footer>
        <span>
          {loaded
            ? `${loaded.scene.props.length} symboles · ${loaded.scene.manifest.regionCatalog.length} régions · ${loaded.scene.locations.length} lieux${loaded.scene.manifest.distance ? ` · Étendue ${Math.round(loaded.scene.manifest.bounds.sourceWidth*loaded.scene.manifest.distance.unitsPerPixel).toLocaleString("fr-FR")} ${loaded.scene.manifest.distance.unit}` : ""}`
            : "Affichage seul · aucune dépendance au studio ni au JSON Azgaar"}
        </span>
        <span data-testid="region-status">
          {label
            ? `${label} — ID ${hovered ?? selected}`
            : "Survolez ou sélectionnez une région"}
          {poi && ` · POI ${poi.id} (${poi.kind})`}
        </span>
      </footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Reader />);
