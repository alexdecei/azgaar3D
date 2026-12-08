import { X } from "lucide-react";
import { DEFAULT_SURFACE, STORYBOOK_SURFACE, type SurfaceSettings } from "../model";

const presets: { label: string; value: SurfaceSettings }[] = [
  { label: "Atlas émeraude", value: { ...STORYBOOK_SURFACE } },
  { label: "Illustré", value: { ...DEFAULT_SURFACE } },
  { label: "Minéral", value: { ...DEFAULT_SURFACE, detail: .8, scale: .7, bump: .27, smoothness: .78, foliage: .18 } },
  { label: "Doux", value: { ...DEFAULT_SURFACE, detail: .28, bump: .06, smoothness: 1, waterDetail: .22, foliage: .15 } },
];
export function MaterialWorkshop({ value, onChange, onClose }: {
  value?: SurfaceSettings; onChange: (value: SurfaceSettings | undefined) => void; onClose: () => void;
}) {
  const s = value ?? DEFAULT_SURFACE;
  const slider = (label: string, key: keyof Omit<SurfaceSettings, "version" | "waterColor" | "artStyle">, min: number, max: number, step = .01) => (
    <label className="material-range" key={key}>
      <span>{label}<output>{(s[key] ?? (key === "assetRoughness" ? 1 : .8)).toFixed(2)}</output></span>
      <input aria-label={label} type="range" min={min} max={max} step={step} value={s[key] ?? (key === "assetRoughness" ? 1 : .8)}
        disabled={!value} onChange={e => onChange({ ...s, [key]: +e.target.value })} />
    </label>
  );
  return <aside className="settings-panel material-workshop" aria-label="Atelier de matériaux">
    <div className="label-row"><h2>Matériaux et lumière</h2><button className="icon-button" aria-label="Fermer les matériaux" onClick={onClose}><X size={16} /></button></div>
    <p className="field-note">Aperçu immédiat · réglages enregistrés dans le projet.</p>
    <label className="material-toggle"><input type="checkbox" aria-label="Activer les matériaux" checked={!!value}
      onChange={e => onChange(e.target.checked ? { ...DEFAULT_SURFACE } : undefined)} />Textures et shading</label>
    <div className="material-presets">{presets.map(p => <button key={p.label} onClick={() => onChange({ ...p.value })}>{p.label}</button>)}</div>
    <fieldset><legend>Sol · herbe, roche, neige</legend>
      {slider("Présence des textures", "detail", 0, 1)}
      {slider("Échelle des textures", "scale", .25, 3, .05)}
      {slider("Relief de surface", "bump", 0, .5)}
      {slider("Adoucissement du shading", "smoothness", 0, 1)}
      {slider("Matité du sol", "roughness", .4, 1)}
    </fieldset>
    <fieldset><legend>Eau · surface continue</legend>
      <label className="material-color">Teinte profonde<input type="color" aria-label="Teinte de l’eau" value={s.waterColor} disabled={!value} onChange={e => onChange({ ...s, waterColor: e.target.value })} /></label>
      {slider("Relief des vaguelettes", "waterDetail", 0, 1)}
      {slider("Échelle des vaguelettes", "waterScale", .25, 3, .05)}
      {slider("Matité de l’eau", "waterRoughness", .12, 1)}
    </fieldset>
    <fieldset><legend>Lumière et végétation</legend>
      {slider("Exposition", "exposure", .6, 1.4)}
      {slider("Intensité du soleil", "sunlight", .5, 3.2)}
      {slider("Nuances du feuillage", "foliage", 0, .5)}
      {s.artStyle && slider("Ombres des sous-bois", "contact", 0, 1)}
      {slider("Matité des assets", "assetRoughness", .25, 1)}
    </fieldset>
    <button className="quiet-button" onClick={() => onChange({ ...DEFAULT_SURFACE })}>Réinitialiser les matériaux</button>
  </aside>;
}
