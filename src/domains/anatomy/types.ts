import type { AkshaDiagram } from '../../core/canvas.js';
import type { AnatomyOptions } from '../bioTheme.js';

export type AnatomyBodySystem =
  | 'skeletal'
  | 'muscular'
  | 'digestive'
  | 'urinary'
  | 'reproductive'
  | 'nervous'
  | 'cardiovascular'
  | 'respiratory'
  | 'endocrine'
  | 'lymphatic'
  | 'integumentary'
  | 'sensory';

export interface AnatomySourceMeta {
  origin: string;
  creator: string;
  url: string;
  license: string;
  attribution: string;
  attributionRequired?: boolean;
  modificationStatus: string;
}

export interface RawAnatomySvgAsset {
  viewBox: [number, number, number, number];
  contentBox?: [number, number, number, number];
  markup: string;
  source: AnatomySourceMeta;
}

export interface AnatomyStructureAnchor {
  id: string;
  name: string;
  scientificName?: string;
  /** Layer category for layer toggling (e.g. 'vessels', 'chambers', 'skeletal', 'nerves'). */
  layer?: string;
  /** Normalized X inside contentBox (0..1). */
  x: number;
  /** Normalized Y inside contentBox (0..1). */
  y: number;
  side?: 'left' | 'right';
  description?: string;
  color?: string;
  number?: number;
  /** Optional SVG attribute/color/id matcher for region highlighting. */
  regionPattern?: string;
}

export interface AnatomyViewSpec {
  view: string;
  label: string;
  /** Key in bundled SVG packs, if backed by an imported vector asset. */
  assetKey?: string;
  /** Optional procedural textbook plate renderer when supplementing or composing views. */
  procedural?: (d: AkshaDiagram, opts: ExtendedAnatomyOptions) => void;
  /** Source metadata override for procedural plates. */
  source?: AnatomySourceMeta;
  structures: AnatomyStructureAnchor[];
  layers?: string[];
}

export interface AnatomyAssetEntry {
  id: string;
  title: string;
  subtitle: string;
  system: AnatomyBodySystem;
  aliases: string[];
  defaultView: string;
  views: Record<string, AnatomyViewSpec>;
  description: string;
}

export type AnatomyDetailLevel = 'high' | 'medium' | 'schematic';
export type AnatomyLabelMode = 'callout' | 'numbered' | 'both' | 'internal' | 'legend';
export type AnatomyTerminology = 'common' | 'scientific' | 'both';

export interface ExtendedAnatomyOptions extends AnatomyOptions {
  detail?: AnatomyDetailLevel;
  labelMode?: AnatomyLabelMode;
  terminology?: AnatomyTerminology;
  layers?: string[];
  hideLayers?: string[];
  legend?: boolean;
  attribution?: boolean;
  interactive?: boolean;
  zoomRegion?: string;
  trimWhitespace?: boolean;
  style?: 'atlas' | 'themed' | 'blueprint';
  numberMarkers?: boolean;
}
