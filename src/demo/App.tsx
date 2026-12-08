import { AssetLabels, castingPosition } from "./AssetLabels";
import { BIOMES } from "../biomes";
import { MaterialWorkshop } from "./MaterialWorkshop";
import {
  useEffect,
  useRef,
  useState,
  useMemo,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  Mountain,
  TreePine,
  Paintbrush,
  Undo2,
  Redo2,
  Download,
  FolderOpen,
  Compass,
  SlidersHorizontal,
  Plus,
  Minus,
  Maximize2,
  Eye,
  ArrowUpRight,
  X,
  Check,
  ChevronDown,
  Leaf,
  Move,
  Sun,
  Grid2X2,
  RotateCcw,
  Upload,
  Info,
  Camera,
  Layers,
} from "lucide-react";
import {
  WorldDioramaViewer,
  type SurfaceEvent,
} from "../viewer/WorldDioramaViewer";
import { BrushRing } from "../editor/BrushRing";
import { parseAzgaar, type NormalizedMap } from "../azgaar/parser";
import { generateScene } from "../generation/generate";
import {
  DEFAULT_ASSETS,
  loadDefaultAssets,
  bytesToBase64,
  base64ToBytes,
} from "../assets/registry";
import {
  DEFAULT_PARAMETERS,
  surfaceSchema,
  type SurfaceSettings,
  GROUND_PALETTE,
  type DioramaProject,
  type SceneBundle,
  type PaintStroke,
  type AssetFiles,
  type UV,
  type GenerationParameters,
} from "../model";
import { applyDab, applyStrokes, interpolatePoints } from "../editor/engine";
import {
  activeStrokes,
  commitStroke,
  undo,
  redo,
  resetLayer,
} from "../editor/history";
import { hashText, parseProject, serializeProject } from "../export/project";
import { exportSceneBundle, importSceneBundle } from "../export/bundle";
import { validateGlb } from "../export/assets";

function download(bytes: Uint8Array | string, name: string, type: string) {
  const blob = new Blob(
    [typeof bytes === "string" ? bytes : bytes.slice().buffer],
    { type },
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
const waitFrame = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 20)),
  );
type Tool = PaintStroke["tool"];
function IconButton({
  label,
  children,
  onClick,
  disabled,
  active,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      className={`icon-button ${active ? "active" : ""}`}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
export function App() {
  const [project, setProject] = useState<DioramaProject | null>(null),
    projectRef = useRef<DioramaProject | null>(null),
    [base, setBase] = useState<SceneBundle | null>(null),
    baseRef = useRef<SceneBundle | null>(null),
    [scene, setScene] = useState<SceneBundle | null>(null),
    sceneRef = useRef<SceneBundle | null>(null),
    mapRef = useRef<NormalizedMap | null>(null),
    [assetFiles, setAssetFiles] = useState<AssetFiles>({});
  const [busy, setBusy] = useState("Préparation de Mundokaï…"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [editing, setEditing] = useState(false),
    [tool, setTool] = useState<Tool>("vegetation"),
    [radius, setRadius] = useState(0.035),
    [hardness, setHardness] = useState(0.45),
    [strength, setStrength] = useState(0.55),
    [density, setDensity] = useState(0.55),
    [family, setFamily] = useState("conifer"),
    [color, setColor] = useState(GROUND_PALETTE[0].color),
    [heightAction, setHeightAction] = useState<PaintStroke["action"]>("raise"),
    [erase, setErase] = useState(false),
    [targetHeight, setTargetHeight] = useState(4),
    [point, setPoint] = useState<UV | null>(null),
    [space, setSpace] = useState(false),
    [comparing, setComparing] = useState(false),
    [revision, setRevision] = useState(0),
    [selected, setSelected] = useState<string | null>(null),
    [hovered, setHovered] = useState<string | null>(null),
    [poi, setPoi] = useState(""),
    [settings, setSettings] = useState(false),
    [materials, setMaterials] = useState(false),
    [help, setHelp] = useState(false),
    [assetDialog, setAssetDialog] = useState(false),
    [resetConfirm, setResetConfirm] = useState(false),
    [view, setView] = useState<"world" | "west" | "detail" | "gallery">("world"),
    [viewKey, setViewKey] = useState(0),
    [stats, setStats] = useState({
      calls: 0,
      triangles: 0,
      fps: 0,
      geometries: 0,
      textures: 0,
    }),
    [generatedMs, setGeneratedMs] = useState(0),
    [theme, setTheme] = useState(false);
  const [draft, setDraft] = useState<GenerationParameters>({
    ...DEFAULT_PARAMETERS,
  });
  const input = useRef<HTMLInputElement>(null),
    stroke = useRef<PaintStroke | null>(null),
    dragId = useRef<number | null>(null),
    lastUV = useRef<UV | null>(null),
    raf = useRef(0),
    pending = useRef<UV[]>([]),
    boot = useRef(false),
    captureTarget = useRef<{
      releasePointerCapture: (id: number) => void;
    } | null>(null);
  const showNotice = (s: string) => {
    setNotice(s);
  };
  const updateProject = (p: DioramaProject) => {
    projectRef.current = p;
    setProject(p);
  };
  const updateSurface = (value: SurfaceSettings | undefined) => {
    if (!projectRef.current || !baseRef.current || !sceneRef.current) return;
    finish();
    const surface = value ? surfaceSchema.parse(value) : undefined,
      p = { ...projectRef.current, parameters: { ...projectRef.current.parameters, surface } };
    updateProject(p);
    setDraft(previous => ({ ...previous, surface }));
    for (const world of [baseRef.current, sceneRef.current]) {
      world.manifest = { ...world.manifest, style: { ...world.manifest.style!, surface } };
    }
    setScene({ ...sceneRef.current }); setRevision(v => v + 1);
  };
  const install = (
    p: DioramaProject,
    b: SceneBundle,
    files: AssetFiles,
    m: NormalizedMap,
  ) => {
    mapRef.current = m;
    updateProject(p);
    setDraft({ ...p.parameters });
    baseRef.current = b;
    setBase(b);
    sceneRef.current = applyStrokes(b, activeStrokes(p));
    setScene(sceneRef.current);
    setAssetFiles(files);
    setView(b.manifest.cameraFocus ? "west" : "world");
    setViewKey(k=>k+1);
    setSelected(null);
    setPoi("");
    setRevision((v) => v + 1);
  };
  const openSource = async (text: string) => {
    const start = performance.now();
    const map = parseAzgaar(text),
      hash = await hashText(text),
      files = await loadDefaultAssets();
    const p: DioramaProject = {
      format: "azgaar-diorama-project",
      version: 1,
      source: {
        type: "azgaar-full-json",
        json: text,
        sha256: hash,
        name: map.name,
      },
      parameters: { ...DEFAULT_PARAMETERS },
      assets: DEFAULT_ASSETS,
      strokes: [],
      historyCursor: 0,
    };
    const b = generateScene(map, p.parameters, hash, p.assets);
    if(b.manifest.style?.biomeZones) p.parameters={...p.parameters,biomeOverrides:Object.fromEntries(b.manifest.style.biomeZones.map(z=>[z.stateId,z.biome]))};
    install(p, b, files, map);
    setGeneratedMs(performance.now() - start);
    if (map.warnings.length)
      showNotice(
        `${map.warnings.length} éléments secondaires ignorés ; détails dans la console.`,
      );
    console.info("Azgaar import", map.warnings);
  };
  useEffect(() => {
    if (boot.current) return;
    boot.current = true;
    void (async () => {
      try {
        const response = await fetch("/sample-source.json");
        if (!response.ok)
          throw new Error(
            "Exemple absent. Importez votre JSON Full pour commencer.",
          );
        await openSource(await response.text());
      } catch (e) {
        setError(String(e instanceof Error ? e.message : e));
      } finally {
        setBusy("");
      }
    })();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(id);
  }, [notice]);
  const replay = (p: DioramaProject) => {
    updateProject(p);
    if (baseRef.current) {
      sceneRef.current = applyStrokes(baseRef.current, activeStrokes(p));
      setScene(sceneRef.current);
      setRevision((v) => v + 1);
    }
  };
  const flush = () => {
    raf.current = 0;
    if (!stroke.current || !sceneRef.current || !baseRef.current) return;
    for (const uv of pending.current) {
      const points = lastUV.current
        ? interpolatePoints(
            lastUV.current,
            uv,
            stroke.current.radiusUV,
            sceneRef.current.terrain.depth / sceneRef.current.terrain.width,
          )
        : [uv];
      for (const pt of points) {
        applyDab(sceneRef.current, baseRef.current, stroke.current, pt);
        stroke.current.points.push(pt);
      }
      lastUV.current = uv;
    }
    pending.current = [];
    setRevision((v) => v + 1);
  };
  const finish = (cancel = false) => {
    cancelAnimationFrame(raf.current);
    if (!stroke.current) return;
    flush();
    const done = stroke.current;
    stroke.current = null;
    pending.current = [];
    lastUV.current = null;
    const id = dragId.current;
    dragId.current = null;
    if (id !== null) {
      try {
        captureTarget.current?.releasePointerCapture(id);
      } catch {
        /* already released */
      }
    }
    captureTarget.current = null;
    if (projectRef.current) {
      if (cancel) replay(projectRef.current);
      else if (done.points.length) {
        const p = commitStroke(projectRef.current, done);
        updateProject(p);
        setScene({ ...sceneRef.current! });
        if (done.tool === "height")
          showNotice(
            "Relief visuel retouché. Les cours d’eau suivent le terrain, sans recalcul hydrologique.",
          );
      }
    }
  };
  useEffect(() => {
    const up = () => finish(),
      cancel = () => finish(true);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("blur", cancel);
    };
  }, []);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,select,textarea")) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (stroke.current) finish();
        setSpace(true);
      }
      if (e.key === "Escape") {
        finish(true);
        setEditing(false);
        setPoint(null);
        setSettings(false);
        setMaterials(false);
        setHelp(false);
        setAssetDialog(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        finish();
        if (projectRef.current)
          replay(
            e.shiftKey ? redo(projectRef.current) : undo(projectRef.current),
          );
      }
    };
    const keyup = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    const blur = () => {
      setSpace(false);
      setComparing(false);
    };
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", blur);
    };
  }, []);
  const down = ({ uv, event }: SurfaceEvent) => {
    if (
      !editing ||
      space ||
      comparing ||
      busy ||
      event.button !== 0 ||
      !projectRef.current ||
      !sceneRef.current
    )
      return;
    event.stopPropagation();
    const capturer = event.target as unknown as {
      setPointerCapture: (id: number) => void;
      releasePointerCapture: (id: number) => void;
    };
    capturer.setPointerCapture(event.pointerId);
    captureTarget.current = capturer;
    dragId.current = event.pointerId;
    stroke.current = {
      id: crypto.randomUUID(),
      tool,
      action: erase ? "erase" : tool === "height" ? heightAction : "paint",
      points: [],
      radiusUV: radius,
      hardness,
      strength,
      color,
      family,
      density,
      targetHeight,
      seed:
        (projectRef.current.parameters.seed +
          projectRef.current.strokes.length * 7919) |
        0,
    };
    pending.current = [uv];
    lastUV.current = null;
    flush();
  };
  const move = ({ uv, event }: SurfaceEvent) => {
    if (uv.u < 0 || uv.v < 0 || uv.u > 1 || uv.v > 1) return;
    setPoint(uv);
    if (stroke.current && event.pointerId === dragId.current) {
      event.stopPropagation();
      pending.current.push(uv);
      if (!raf.current) raf.current = requestAnimationFrame(flush);
    }
  };
  const importFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    finish();
    setBusy("Ouverture du fichier…");
    setError("");
    await waitFrame();
    try {
      if (f.size > 220_000_000)
        throw new Error("Fichier trop volumineux (220 Mo maximum).");
      if (f.name.toLowerCase().endsWith(".zip")) {
        const result = importSceneBundle(new Uint8Array(await f.arrayBuffer()));
        setProject(null);
        projectRef.current = null;
        baseRef.current = null;
        setBase(null);
        mapRef.current = null;
        sceneRef.current = result.scene;
        setScene(result.scene);
        setView(result.scene.manifest.cameraFocus ? "west" : "world");setViewKey(k=>k+1);
        setAssetFiles(result.files);
        setEditing(false);
        setSelected(null);
        showNotice(
          "Scène ouverte en lecture seule. Ouvrez le projet .azd pour retoucher.",
        );
      } else {
        const text = await f.text();
        const candidate = JSON.parse(text) as { format?: string };
        if (candidate.format === "azgaar-diorama-project") {
          const p = await parseProject(text),
            map = parseAzgaar(p.source.json);
          const files: AssetFiles = {};
          for (const asset of p.assets) {
            if (!asset.data)
              throw new Error(
                `Le projet ne contient pas le modèle ${asset.label}.`,
              );
            files[asset.path] = base64ToBytes(asset.data);
          }
          install(
            p,
            generateScene(map, p.parameters, p.source.sha256, p.assets),
            files,
            map,
          );
          showNotice("Projet rechargé. Son historique est disponible.");
        } else await openSource(text);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };
  const save = () => {
    finish();
    if (!projectRef.current) return;
    const p = {
      ...projectRef.current,
      assets: projectRef.current.assets.map((a) => ({
        ...a,
        data: bytesToBase64(assetFiles[a.path]),
      })),
    };
    download(serializeProject(p), `${p.source.name}.azd`, "application/json");
    showNotice("Projet sauvegardé : source, modèles et historique inclus.");
  };
  const exportScene = async () => {
    finish();
    if (!sceneRef.current) return;
    setBusy("Préparation de la scène portable…");
    await waitFrame();
    try {
      const bytes = exportSceneBundle(sceneRef.current, assetFiles);
      download(
        bytes,
        `${sceneRef.current.manifest.name}.scene.zip`,
        "application/zip",
      );
      showNotice(
        `Scène exportée · ${(bytes.length / 1048576).toFixed(1)} Mo · sans éditeur ni JSON source.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };
  const regenerate = async () => {
    if (!projectRef.current || !mapRef.current) return;
    finish();
    setBusy("Régénération du diorama…");
    await waitFrame();
    try {
      const start = performance.now(),
        p = { ...projectRef.current, parameters: draft },
        b = generateScene(
          mapRef.current,
          p.parameters,
          p.source.sha256,
          p.assets,
        );
      install(p, b, assetFiles, mapRef.current);
      setGeneratedMs(performance.now() - start);
      setSettings(false);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy("");
    }
  };
  const addAsset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!projectRef.current) return;
    const form = new FormData(e.currentTarget),
      file = form.get("model") as File;
    try {
      if (!file.size || file.size > 15_000_000)
        throw new Error("Choisissez un GLB autonome de moins de 15 Mo.");
      const data = new Uint8Array(await file.arrayBuffer());
      validateGlb(data);
      const id = `custom-${crypto.randomUUID()}`,
        asset = {
          id,
          label: String(form.get("label")),
          license: String(form.get("license")),
          author: String(form.get("author")),
          source: "import-local",
          category: "custom" as const,
          familyId: id,
          sourceFile: file.name,
          height: 1.3,
          path: `assets/${id}.glb`,
          data: bytesToBase64(data),
        },
        p = {
          ...projectRef.current,
          assets: [...projectRef.current.assets, asset],
        };
      const files = { ...assetFiles, [asset.path]: data };
      updateProject(p);
      setAssetFiles(files);
      if (baseRef.current) {
        const b = {
          ...baseRef.current,
          manifest: { ...baseRef.current.manifest, assets: p.assets },
        };
        baseRef.current = b;
        setBase(b);
        replay(p);
      }
      setFamily(id);
      setAssetDialog(false);
      setView("gallery");
      setViewKey((v) => v + 1);
      showNotice(
        "Modèle ajouté. Vérifiez sa silhouette dans la galerie avant de peindre.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const changeView = (v: typeof view) => {
    finish();
    setView(v);
    setViewKey((k) => k + 1);
  };
  const displayed = useMemo(() => {
    if (!scene) return null;
    if (view === "gallery") {
      const s = structuredClone(scene);
      const t = s.terrain;
      s.terrain = {
        ...t,
        nx: 17,
        nz: 17,
        width: 26,
        depth: 19,
        heights: Array(289).fill(0),
        colors: Array.from(
          { length: 867 },
          (_, i) => [0.32, 0.42, 0.23][i % 3],
        ),
        land: Array(289).fill(1),
        biomes: Array(289).fill(4),
        regionMask: Array(289).fill(0),
        waterPatches: [],
      };
      s.props = s.manifest.assets.map((a, i) => ({
        id: `gallery-${a.id}`,
        assetId: a.id,
        position: castingPosition(i, s.manifest.assets.length),
        rotation: 0,
        scale: 1.45,
      }));
      s.regions = [];
      s.lines = [];
      s.locations = [];
      return s;
    }
    return comparing && base ? base : scene;
  }, [scene, base, comparing, view]);
  const currentRegion = scene?.manifest.regionCatalog.find(
      (r) => r.sourceId === (hovered ?? selected),
    ),
    selectedRegion = scene?.manifest.regionCatalog.find(
      (r) => r.sourceId === selected,
    );
  const hoveredRegion = scene?.manifest.regionCatalog.find(r => r.sourceId === hovered),
    selectedZone = scene?.manifest.style?.biomeZones?.find(z => z.stateId === selected),
    hoveredZone = scene?.manifest.style?.biomeZones?.find(z => z.stateId === hovered);
  const noPaint = !editing || space || comparing || view === "gallery";
  return (
    <div className={`app ${theme ? "night-ui" : ""}`}>
      <input
        ref={input}
        type="file"
        className="sr-only"
        accept=".json,.azd,.zip"
        aria-label="Importer une carte ou un projet"
        onChange={importFile}
      />
      <header className="topbar">
        <a href="#" className="brand" aria-label="Atlas studio">
          <span className="brand-mark">
            <Mountain size={23} />
          </span>
          <span>
            atlas<span className="brand-dot">.</span>
          </span>
          <span className="brand-sub">DIORAMA STUDIO</span>
        </a>
        <div className="top-center">
          <span className="live-dot" />
          {scene?.manifest.name ?? "Nouveau monde"}
          <ChevronDown size={13} />
          <span className="version-tag">POC V2</span>
        </div>
        <div className="header-actions">
          <button
            className="quiet-button import-button"
            onClick={() => input.current?.click()}
          >
            <FolderOpen size={16} />
            Ouvrir
          </button>
          <button
            className="quiet-button"
            disabled={!project || !!busy}
            onClick={save}
          >
            <Download size={16} />
            <span>Sauvegarder</span>
          </button>
          <button
            className="primary-button export-button"
            disabled={!scene || !!busy}
            onClick={() => void exportScene()}
          >
            Exporter la scène
            <ArrowUpRight size={16} />
          </button>
        </div>
      </header>
      <main className="workspace">
        <div
          className="scene-canvas"
          data-testid="scene"
          onPointerMove={e => { const r=e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--pointer-x",`${e.clientX-r.left+16}px`);e.currentTarget.style.setProperty("--pointer-y",`${e.clientY-r.top+18}px`); }}
          onPointerLeave={() => {
            setHovered(null);
            if (!stroke.current) setPoint(null);
          }}
        >
          {displayed && (
            <WorldDioramaViewer
              scene={displayed}
              assetFiles={assetFiles}
              revision={revision}
              selectedRegionId={!editing && view !== "gallery" ? selected : null}
              hoveredRegionId={!editing && view !== "gallery" ? hovered : null}
              onRegionHover={setHovered}
              onRegionSelect={id=>{setSelected(id);setPoi("");}}
              onPoiSelect={(id, kind) =>
                setPoi(
                  scene?.locations.find(
                    (p) =>
                      p.sourceId === id && p.sourceKind === (kind ?? "burg"),
                  )?.label ?? id,
                )
              }
              primaryNavigation={noPaint}
              selectable={!editing && view !== "gallery"}
              onSurfaceDown={noPaint ? undefined : down}
              onSurfaceMove={view === "gallery" ? undefined : move}
              onSurfaceUp={() => finish()}
              view={view}
              viewKey={viewKey}
              onStats={setStats}
              onError={setError}
            >
              {view === "gallery" && (
                <AssetLabels assets={displayed.manifest.assets} />
              )}
              {editing && view !== "gallery" && !comparing && !space && (
                <BrushRing
                  terrain={displayed.terrain}
                  point={point}
                  radius={radius}
                  hardness={hardness}
                  revision={revision}
                />
              )}
            </WorldDioramaViewer>
          )}
          {!editing && view !== "gallery" && hoveredRegion && hovered !== selected && <div className="region-hover-label" data-testid="state-hover-name">
            <span>{hoveredRegion.label}</span>{hoveredZone && <small>{hoveredZone.summary ?? BIOMES[hoveredZone.biome].label}</small>}
          </div>}
        </div>
        <div className="world-caption">
          <div className="eyebrow">VOTRE MONDE, UNE AUTRE DIMENSION</div>
          <h1>
            {scene?.manifest.name ?? "Un monde à façonner"}
            <span className="caption-dot">.</span>
          </h1>
          <p>
            {view === "gallery"
              ? "Les silhouettes, à la même échelle et sous la même lumière."
              : editing
                ? "Quelques gestes pour lui donner votre regard."
                : scene?.manifest.style?.biomeZones ? `${scene.manifest.style.biomeZones.length} États · ${new Set(scene.manifest.style.biomeZones.map(z=>z.biome)).size} biomes${scene.manifest.distance ? ` · Carte de ${Math.round(scene.manifest.bounds.sourceWidth*scene.manifest.distance.unitsPerPixel).toLocaleString("fr-FR")} ${scene.manifest.distance.unit}` : ""}` : "Une géographie familière. Une nouvelle perspective."}
          </p>
        </div>
        <div className="mode-switch" role="group" aria-label="Mode">
          <button
            className={!editing ? "selected" : ""}
            onClick={() => {
              finish();
              setEditing(false);
              setPoint(null);
            }}
          >
            <Compass size={16} />
            Explorer
          </button>
          <button
            disabled={!project}
            className={editing ? "selected" : ""}
            onClick={() => {
              setEditing(true);
              if (view === "gallery") changeView("world");
            }}
          >
            <Paintbrush size={16} />
            Éditer
          </button>
        </div>
        {editing && project && (
          <aside className="editor-panel">
            <div className="panel-heading">
              <span className="eyebrow">ATELIER</span>
              <span className="subtle">
                {project.historyCursor} retouche
                {project.historyCursor > 1 ? "s" : ""}
              </span>
            </div>
            <h2>Façonner le paysage</h2>
            <div className="tool-tabs">
              {(
                [
                  { id: "vegetation", label: "Végétation", icon: TreePine },
                  { id: "ground", label: "Sol", icon: Layers },
                  { id: "height", label: "Relief", icon: Mountain },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  className={tool === t.id ? "selected" : ""}
                  onClick={() => {
                    finish();
                    setTool(t.id);
                    setErase(false);
                  }}
                >
                  <t.icon size={18} />
                  {t.label}
                </button>
              ))}
            </div>
            <div className="panel-content">
              {tool === "vegetation" && (
                <>
                  <div className="label-row">
                    <label>Famille végétale</label>
                    <button
                      className="text-link"
                      onClick={() => setAssetDialog(true)}
                      aria-label="Ajouter un modèle GLB"
                    >
                      <Plus size={13} />
                      Ajouter
                    </button>
                  </div>
                  <div className="family-grid">
                    {project.assets
                      .filter(
                        (a) =>
                          a.category !== "rock" && (!a.role || a.role === "nature") &&
                          (!a.familyId || a.familyId === a.id),
                      )
                      .map((a) => (
                        <button
                          key={a.id}
                          className={`family-card ${family === a.id && !erase ? "selected" : ""}`}
                          onClick={() => {
                            setFamily(a.id);
                            setErase(false);
                          }}
                        >
                          <span className={`tree-symbol ${a.id}`}>
                            <TreePine size={34} />
                          </span>
                          <span>{a.label}</span>
                          {family === a.id && !erase && (
                            <Check className="family-check" size={12} />
                          )}
                        </button>
                      ))}
                  </div>
                  <p className="field-note">
                    Des bosquets symboliques, naturellement espacés.
                  </p>
                  <Range
                    label="Densité"
                    value={density}
                    onChange={setDensity}
                    min={0}
                    max={1}
                    step={0.05}
                    suffix={`${Math.round(density * 100)} %`}
                  />
                </>
              )}
              {tool === "ground" && (
                <>
                  <label>Palette naturelle</label>
                  <div className="ground-grid">
                    {GROUND_PALETTE.map((p) => (
                      <button
                        key={p.id}
                        className={
                          color === p.color && !erase ? "selected" : ""
                        }
                        onClick={() => {
                          setColor(p.color);
                          setErase(false);
                        }}
                      >
                        <span style={{ background: p.color }} />
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <label className="color-input">
                    Teinte personnalisée
                    <input
                      aria-label="Teinte personnalisée"
                      type="color"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                    />
                  </label>
                </>
              )}
              {tool === "height" && (
                <>
                  <label>Sculpter en douceur</label>
                  <div className="height-grid">
                    {(
                      [
                        { id: "raise", label: "Rehausser", icon: Plus },
                        { id: "lower", label: "Abaisser", icon: Minus },
                        { id: "smooth", label: "Lisser", icon: Move },
                        { id: "flatten", label: "Aplanir", icon: Maximize2 },
                      ] as const
                    ).map((a) => (
                      <button
                        key={a.id}
                        className={
                          heightAction === a.id && !erase ? "selected" : ""
                        }
                        onClick={() => {
                          setHeightAction(a.id);
                          setErase(false);
                        }}
                      >
                        <a.icon size={16} />
                        {a.label}
                      </button>
                    ))}
                  </div>
                  {heightAction === "flatten" && (
                    <Range
                      label="Hauteur cible"
                      value={targetHeight}
                      onChange={setTargetHeight}
                      min={0.2}
                      max={30}
                      step={0.2}
                      suffix={targetHeight.toFixed(1)}
                    />
                  )}
                  <p className="field-note">
                    Les côtes sont protégées. Les cours d’eau suivent le relief
                    ; leur hydrologie n’est pas recalculée.
                  </p>
                </>
              )}
              <div className="panel-divider" />
              <Range
                label="Taille du pinceau"
                value={radius}
                onChange={setRadius}
                min={0.008}
                max={0.1}
                step={0.002}
                suffix={`${Math.round(radius * 1000)}`}
              />
              <Range
                label="Dureté"
                value={hardness}
                onChange={setHardness}
                min={0}
                max={1}
                step={0.05}
                suffix={`${Math.round(hardness * 100)} %`}
              />
              <Range
                label="Intensité"
                value={strength}
                onChange={setStrength}
                min={0.05}
                max={1}
                step={0.05}
                suffix={`${Math.round(strength * 100)} %`}
              />
              <button
                className={`erase-button ${erase ? "selected" : ""}`}
                onClick={() => setErase(!erase)}
              >
                <RotateCcw size={14} />
                Restaurer l’original au pinceau
              </button>
            </div>
            <div className="history-row">
              <IconButton
                label="Annuler (Ctrl Z)"
                disabled={!project.historyCursor}
                onClick={() => replay(undo(projectRef.current!))}
              >
                <Undo2 size={17} />
              </IconButton>
              <IconButton
                label="Rétablir (Ctrl Maj Z)"
                disabled={project.historyCursor === project.strokes.length}
                onClick={() => replay(redo(projectRef.current!))}
              >
                <Redo2 size={17} />
              </IconButton>
              <span />
              <button
                className="text-link"
                onClick={() => setResetConfirm(true)}
              >
                Réinitialiser la couche
              </button>
            </div>
          </aside>
        )}
        {!editing && (selectedRegion || poi) && (
          <div className="selection-panel">
            <span className="eyebrow">
              {poi
                ? "LIEU AZGAAR"
                : scene?.manifest.regionLayer === "province"
                  ? "PROVINCE AZGAAR"
                  : "ÉTAT AZGAAR"}
            </span>
            <button
              aria-label="Fermer la sélection"
              onClick={() => {
                setSelected(null);
                setPoi("");
              }}
            >
              <X size={15} />
            </button>
            <h3>{poi || selectedRegion?.label}</h3>
            {!poi && selectedZone && <p className="zone-biome-label"><i style={{background:BIOMES[selectedZone.biome].ground}}/>{selectedZone.summary ?? BIOMES[selectedZone.biome].label}</p>}
            {!poi && <span>ID source · {selectedRegion?.sourceId}</span>}
          </div>
        )}
        <div className="view-controls">
          <IconButton label="Matériaux et lumière" active={materials} disabled={!project}
            onClick={() => { setMaterials(!materials); setSettings(false); }}><Layers size={18} /></IconButton>
          {scene?.manifest.cameraFocus && <IconButton label="Continent ouest" active={view === "west"}
            onClick={() => changeView("west")}><Compass size={18} /></IconButton>}
          <IconButton
            label="Vue globale"
            active={view === "world"}
            onClick={() => changeView("world")}
          >
            <Maximize2 size={18} />
          </IconButton>
          <IconButton
            label="Vue rapprochée"
            active={view === "detail"}
            onClick={() => changeView("detail")}
          >
            <TreePine size={18} />
          </IconButton>
          <IconButton
            label="Galerie des modèles"
            active={view === "gallery"}
            onClick={() => changeView("gallery")}
          >
            <Grid2X2 size={18} />
          </IconButton>
          <span className="control-divider" />
          <IconButton
            label="Réglages du monde"
            active={settings}
            onClick={() => { setSettings(!settings); setMaterials(false); }}
            disabled={!project}
          >
            <SlidersHorizontal size={18} />
          </IconButton>
          <IconButton label="Aide et raccourcis" onClick={() => setHelp(true)}>
            <Info size={18} />
          </IconButton>
        </div>
        {editing && (
          <button
            className={`compare-button ${comparing ? "selected" : ""}`}
            disabled={view === "gallery"}
            onPointerDown={(e) => {
              finish();
              e.currentTarget.setPointerCapture(e.pointerId);
              setComparing(true);
            }}
            onPointerUp={() => setComparing(false)}
            onPointerCancel={() => setComparing(false)}
            onLostPointerCapture={() => setComparing(false)}
          >
            <Eye size={16} />
            {comparing ? "Original" : "Avant / Après"}
            <span>maintenir</span>
          </button>
        )}
        <div className="compass">
          <span>N</span>
          <div>↑</div>
        </div>
        <div className="map-credit">
          AZGAAR → DIORAMA<span>Quaternius · KayKit · CC0</span>
        </div>
        {materials && project && <MaterialWorkshop value={project.parameters.surface} onChange={updateSurface} onClose={() => setMaterials(false)} />}
        {settings && project && (
          <aside className="settings-panel">
            <div className="label-row">
              <h2>Interprétation du monde</h2>
              <IconButton
                label="Fermer les réglages"
                onClick={() => setSettings(false)}
              >
                <X size={16} />
              </IconButton>
            </div>
            <Range
              label="Amplitude du relief"
              value={draft.verticalScale}
              min={4}
              max={45}
              step={1}
              suffix={`${draft.verticalScale}`}
              onChange={(v) => setDraft({ ...draft, verticalScale: v })}
            />
            <Range
              label="Présence des bosquets"
              value={draft.treeDensity}
              min={0}
              max={1}
              step={0.05}
              suffix={`${Math.round(draft.treeDensity * 100)} %`}
              onChange={(v) => setDraft({ ...draft, treeDensity: v })}
            />
            <Range
              label="Échelle des arbres"
              value={draft.treeScale}
              min={0.2}
              max={2}
              step={0.01}
              suffix={`${draft.treeScale.toFixed(2)}×`}
              onChange={(v) => setDraft({ ...draft, treeScale: v })}
            />
            <label className="stack-label">
              Graine
              <input
                type="number"
                value={draft.seed}
                onChange={(e) =>
                  setDraft({ ...draft, seed: Number(e.target.value) | 0 })
                }
              />
            </label>
            <label className="stack-label">
              Régions
              <select
                value={draft.regionLayer}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    regionLayer: e.target.value as "state" | "province",
                  })
                }
              >
                <option value="state">États</option>
                <option value="province">Provinces</option>
              </select>
            </label>
            <button
              className="primary-button wide"
              onClick={() => void regenerate()}
            >
              Appliquer l’interprétation
              <ArrowUpRight size={15} />
            </button>
            <p className="field-note">
              Vos retouches sont conservées et rejouées.
            </p>
            <button className="quiet-button" onClick={() => setTheme(!theme)}>
              <Sun size={16} />
              {theme ? "Interface claire" : "Interface sombre"}
            </button>
          </aside>
        )}
        {busy && (
          <div className="loading-overlay">
            <div className="loading-card">
              <Mountain size={30} />
              <span className="loader" />
              <h2>{busy}</h2>
              <p>Le paysage prend du relief.</p>
            </div>
          </div>
        )}
        {error && (
          <div className="error-toast" role="alert">
            <Info size={18} />
            <div>
              <strong>Ouverture impossible</strong>
              <p>{error}</p>
            </div>
            <button aria-label="Fermer l’erreur" onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <div className="notice" role="status">
            <Check size={16} />
            {notice}
          </div>
        )}
      </main>
      <footer className="statusbar">
        <div>
          <span className="live-dot" />
          {busy ? "Préparation" : scene ? "Paysage prêt" : "Importez un monde"}
          <span className="status-separator" />
          {currentRegion?.label ??
            (editing ? "Retouches non destructives" : "Explorer librement")}
        </div>
        <div className="navigation-hint">
          {editing
            ? "Glisser pour peindre · Espace + glisser pour déplacer"
            : "Glisser pour déplacer · Clic droit pour orbiter"}
          <span>Molette pour zoomer</span>
        </div>
        <div className="scene-stats">
          {scene?.props.length ?? 0} symboles<span>·</span>
          {Math.round(stats.triangles / 1000)}k triangles<span>·</span>
          {stats.calls || "—"} appels
        </div>
      </footer>
      {help && (
        <Modal title="Un monde, quelques gestes" close={() => setHelp(false)}>
          <p>
            Importez un export <b>JSON Full d’Azgaar</b> avec « Ouvrir ». La
            carte source reste intacte.
          </p>
          <dl>
            <dt>Explorer</dt>
            <dd>
              Glisser : déplacer · clic droit : orbiter · molette : zoomer.
              Cliquez sur une région ou une capitale.
            </dd>
            <dt>Éditer</dt>
            <dd>
              Glisser : peindre · Espace + glisser : déplacer · Échap : quitter
              · Ctrl/Cmd Z : annuler · Ctrl/Cmd Maj Z : rétablir.
            </dd>
            <dt>Projet .azd</dt>
            <dd>
              La source originale, les modèles et l’historique pour continuer
              vos retouches.
            </dd>
            <dt>Scène .zip</dt>
            <dd>
              Le paysage final autonome, prêt pour un lecteur indépendant. Aucun
              éditeur requis.
            </dd>
          </dl>
          <p className="field-note">
            {generatedMs
              ? `Dernière génération : ${(generatedMs / 1000).toFixed(2)} s · `
              : ""}
            {stats.calls} appels de rendu · {stats.geometries} géométries GPU.
            Rendu et assets à comparer à la référence ; validation artistique
            humaine encore requise.
          </p>
          {scene && (
            <label className="stack-label">
              Rechercher un lieu
              <select
                aria-label="Rechercher un lieu"
                defaultValue=""
                onChange={(e) => {
                  setPoi(e.target.selectedOptions[0].text);
                  setHelp(false);
                }}
              >
                <option value="" disabled>
                  Choisir parmi {scene.locations.length} lieux
                </option>
                {scene.locations.map((p) => (
                  <option
                    key={p.sourceKind + p.sourceId}
                    value={p.sourceKind + p.sourceId}
                  >
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </Modal>
      )}
      {assetDialog && (
        <Modal
          title="Ajouter une silhouette"
          close={() => setAssetDialog(false)}
        >
          <p>
            Importez un modèle GLB autonome. Il sera ramené au sol et à
            l’échelle des autres arbres.
          </p>
          <form onSubmit={(e) => void addAsset(e)}>
            <label className="stack-label">
              Modèle GLB
              <input name="model" type="file" accept=".glb" required />
            </label>
            <label className="stack-label">
              Nom de la famille
              <input
                name="label"
                placeholder="Ex. Cerisier"
                required
                maxLength={60}
              />
            </label>
            <label className="stack-label">
              Auteur
              <input name="author" required maxLength={100} />
            </label>
            <label className="stack-label">
              Licence de redistribution
              <input
                name="license"
                placeholder="Ex. CC0-1.0"
                required
                maxLength={200}
              />
            </label>
            <p className="field-note">
              Aucun cerisier n’est fourni par défaut. Importez un modèle dont
              vous disposez des droits de redistribution.
            </p>
            <button className="primary-button wide" type="submit">
              <Upload size={16} />
              Importer et prévisualiser
            </button>
          </form>
        </Modal>
      )}
      {resetConfirm && (
        <Modal
          title="Restaurer cette couche ?"
          close={() => setResetConfirm(false)}
        >
          <p>
            Les retouches de{" "}
            {tool === "ground"
              ? "sol"
              : tool === "height"
                ? "relief"
                : "végétation"}{" "}
            seront restaurées à l’original. Vous pourrez annuler cette action.
          </p>
          <button
            className="primary-button"
            onClick={() => {
              replay(
                resetLayer(
                  projectRef.current!,
                  tool,
                  scene!.terrain.depth / scene!.terrain.width,
                  project!.parameters.seed,
                ),
              );
              setResetConfirm(false);
            }}
          >
            Restaurer la couche
          </button>
        </Modal>
      )}
    </div>
  );
}
function Range({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  suffix: string;
}) {
  return (
    <label className="range-control">
      <span>
        {label}
        <b>{suffix}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className="modal">
      <div className="label-row">
        <h2>{title}</h2>
        <IconButton label="Fermer" onClick={close}>
          <X size={18} />
        </IconButton>
      </div>
      {children}
    </dialog>
  );
}
