import { AkshaDiagram as BaseDiagram } from './core/canvas.js';
import type { PointInput, RenderOptions, RenderResult } from './types.js';
import {
  drawBattery,
  drawCapacitor,
  drawDiode,
  drawIncline,
  drawInductor,
  drawLens,
  drawLogicGate,
  drawMass,
  drawPendulum,
  drawPulley,
  drawResistor,
  drawSpring,
  drawTransistor,
  drawVector,
  drawWall,
  type BatteryOptions,
  type CapacitorOptions,
  type DiodeOptions,
  type InclineOptions,
  type InductorOptions,
  type LensOptions,
  type LogicGateOptions,
  type MassOptions,
  type PendulumOptions,
  type PulleyOptions,
  type ResistorOptions,
  type SpringOptions,
  type TransistorOptions,
  type VectorOptions,
  type WallOptions,
} from './domains/physics.js';
import {
  drawAngleArc,
  drawArea,
  drawAxes,
  drawConic,
  drawNumberLine,
  drawPlot,
  drawTangent,
  drawTriangle,
  drawVenn,
  type AngleArcOptions,
  type AreaOptions,
  type AxesOptions,
  type ConicOptions,
  type NumberLineOptions,
  type PlotOptions,
  type TangentOptions,
  type TriangleOptions,
  type VennOptions,
} from './domains/math.js';
import {
  drawElectronArrow,
  drawEnergyDiagram,
  drawMolecule,
  drawOrbital,
  drawReactionArrow,
  drawTitrationCurve,
  type ElectronArrowOptions,
  type EnergyDiagramOptions,
  type MoleculeOptions,
  type OrbitalOptions,
  type ReactionArrowOptions,
  type TitrationCurveOptions,
} from './domains/chem.js';
import {
  drawBilayer,
  drawDigestiveSystem,
  drawDna,
  drawHumanBrain,
  drawHumanHeart,
  drawLymphaticSystem,
  drawMuscularSystem,
  drawPathwayEdge,
  drawPathwayNode,
  drawPlantDiagram,
  drawReproductiveSystem,
  drawRespiratorySystem,
  drawSkeletalSystem,
  type AnatomyOptions,
  type BilayerOptions,
  type DnaOptions,
  type PathwayEdgeOptions,
  type PathwayNodeOptions,
  type PlantDiagramOptions,
  type ReproductiveOptions,
} from './domains/bio.js';
import {
  flushArchGraph,
  flushArchGraphSync,
  getArchState,
  registerArchEdge,
  registerArchNode,
  type ArchNodeType,
} from './domains/arch.js';
import {
  drawBarChart,
  drawBubblePlot,
  drawCompareCards,
  drawFlowSteps,
  drawHeatmap,
  drawHistogram,
  drawLineChart,
  drawPerspective,
  drawPieChart,
  drawTextureSphere,
  type BarChartOptions,
  type BubblePoint,
  type BubblePlotOptions,
  type CompareCardSpec,
  type DataSeries,
  type FlowStep,
  type HeatmapOptions,
  type HistogramOptions,
  type LineChartOptions,
  type PieChartOptions,
  type PieSlice,
} from './domains/data.js';
import {
  drawContourMap,
  drawEarthLayers,
  drawFault,
  drawGeoBlock,
  drawStrata,
  type FaultOptions,
  type StrataLayer,
  type StrataOptions,
} from './domains/geo.js';
import { ensureSvgDocument } from './core/dom.js';

/**
 * Fluent TypeScript API (`new AkshaDiagram()`) providing all core primitives
 * and domain-specific scientific/engineering builders across PCMB & Software Architecture.
 */
export class AkshaDiagram extends BaseDiagram {
  public static async create(options: RenderOptions = {}): Promise<AkshaDiagram> {
    const doc = await ensureSvgDocument();
    return new AkshaDiagram(options, doc);
  }

  // ---- Physics ----
  public wall(x: number, y: number, length: number, opts?: WallOptions): this {
    drawWall(this, x, y, length, opts);
    return this;
  }

  public spring(from: PointInput, to: PointInput, coils = 8, opts?: SpringOptions): this {
    drawSpring(this, from, to, coils, opts);
    return this;
  }

  public mass(x: number, y: number, w = 64, h = 48, opts?: MassOptions): this {
    drawMass(this, x, y, w, h, opts);
    return this;
  }

  public box(x: number, y: number, w = 64, h = 48, opts?: MassOptions): this {
    drawMass(this, x, y, w, h, opts);
    return this;
  }

  public pulley(cx: number, cy: number, r = 24, opts?: PulleyOptions): this {
    drawPulley(this, cx, cy, r, opts);
    return this;
  }

  public incline(angleDeg = 30, opts?: InclineOptions): this {
    drawIncline(this, angleDeg, opts);
    return this;
  }

  public vector(
    from: PointInput,
    to: PointInput,
    label?: string,
    color?: string,
    opts?: VectorOptions
  ): this {
    drawVector(this, from, to, label, color, opts);
    return this;
  }

  public resistor(from: PointInput, to: PointInput, opts?: ResistorOptions): this {
    drawResistor(this, from, to, opts);
    return this;
  }

  public capacitor(from: PointInput, to: PointInput, opts?: CapacitorOptions): this {
    drawCapacitor(this, from, to, opts);
    return this;
  }

  public lens(x: number, y: number, opts?: LensOptions): this {
    drawLens(this, x, y, opts);
    return this;
  }

  public battery(from: PointInput, to: PointInput, opts?: BatteryOptions): this {
    drawBattery(this, from, to, opts);
    return this;
  }

  public inductor(from: PointInput, to: PointInput, opts?: InductorOptions): this {
    drawInductor(this, from, to, opts);
    return this;
  }

  public diode(from: PointInput, to: PointInput, opts?: DiodeOptions): this {
    drawDiode(this, from, to, opts);
    return this;
  }

  public transistor(x: number, y: number, opts?: TransistorOptions): this {
    drawTransistor(this, x, y, opts);
    return this;
  }

  public logicGate(x: number, y: number, opts?: LogicGateOptions): this {
    drawLogicGate(this, x, y, opts);
    return this;
  }

  public pendulum(pivotX?: number, pivotY?: number, opts?: PendulumOptions): this {
    drawPendulum(this, pivotX, pivotY, opts);
    return this;
  }

  // ---- Mathematics ----
  public axes(opts?: AxesOptions): this {
    drawAxes(this, opts);
    return this;
  }

  public plot(fnExpr: string, opts?: PlotOptions): this {
    drawPlot(this, fnExpr, opts);
    return this;
  }

  public area(fnExpr: string, from?: number, to?: number, opts?: AreaOptions): this {
    drawArea(this, fnExpr, from, to, opts);
    return this;
  }

  public tangent(fnExpr: string, at: number, opts?: TangentOptions): this {
    drawTangent(this, fnExpr, at, opts);
    return this;
  }

  public triangle(A: PointInput, B: PointInput, C: PointInput, opts?: TriangleOptions): this {
    drawTriangle(this, A, B, C, opts);
    return this;
  }

  public angleArc(
    vertex: PointInput,
    p1: PointInput,
    p2: PointInput,
    opts?: AngleArcOptions
  ): this {
    drawAngleArc(this, vertex, p1, p2, opts);
    return this;
  }

  public venn(opts?: VennOptions): this {
    drawVenn(this, opts);
    return this;
  }

  public numberLine(opts?: NumberLineOptions): this {
    drawNumberLine(this, opts);
    return this;
  }

  public conic(opts?: ConicOptions): this {
    drawConic(this, opts);
    return this;
  }

  // ---- Chemistry ----
  public molecule(
    smiles: string,
    x?: number,
    y?: number,
    scale = 1,
    label?: string,
    opts?: MoleculeOptions
  ): this {
    drawMolecule(this, smiles, x, y, scale, label, opts);
    return this;
  }

  public reactionArrow(
    from: PointInput,
    to: PointInput,
    opts?: ReactionArrowOptions
  ): this {
    drawReactionArrow(this, from, to, opts);
    return this;
  }

  public electronArrow(
    from: PointInput,
    to: PointInput,
    opts?: ElectronArrowOptions
  ): this {
    drawElectronArrow(this, from, to, opts);
    return this;
  }

  public orbital(x?: number, y?: number, opts?: OrbitalOptions): this {
    drawOrbital(this, x, y, opts);
    return this;
  }

  public energyDiagram(opts?: EnergyDiagramOptions): this {
    drawEnergyDiagram(this, opts);
    return this;
  }

  public titrationCurve(opts?: TitrationCurveOptions): this {
    drawTitrationCurve(this, opts);
    return this;
  }

  // ---- Biology ----
  public bilayer(from: PointInput, to: PointInput, opts?: BilayerOptions): this {
    drawBilayer(this, from, to, opts);
    return this;
  }

  public dna(x: number, y: number, length = 260, turns = 3, opts?: DnaOptions): this {
    drawDna(this, x, y, length, turns, opts);
    return this;
  }

  public pathwayNode(id: string, label: string, opts?: PathwayNodeOptions): this {
    drawPathwayNode(this, id, label, opts);
    return this;
  }

  public pathwayEdge(
    from: string | PointInput,
    to: string | PointInput,
    opts?: PathwayEdgeOptions
  ): this {
    drawPathwayEdge(this, from, to, opts);
    return this;
  }

  public heart(opts?: AnatomyOptions): this {
    drawHumanHeart(this, opts);
    return this;
  }

  public respiratory(opts?: AnatomyOptions): this {
    drawRespiratorySystem(this, opts);
    return this;
  }

  public digestive(opts?: AnatomyOptions): this {
    drawDigestiveSystem(this, opts);
    return this;
  }

  public brain(opts?: AnatomyOptions): this {
    drawHumanBrain(this, opts);
    return this;
  }

  public reproductive(opts?: ReproductiveOptions): this {
    drawReproductiveSystem(this, opts);
    return this;
  }

  public skeletal(opts?: AnatomyOptions): this {
    drawSkeletalSystem(this, opts);
    return this;
  }

  public muscular(opts?: AnatomyOptions): this {
    drawMuscularSystem(this, opts);
    return this;
  }

  public lymphatic(opts?: AnatomyOptions): this {
    drawLymphaticSystem(this, opts);
    return this;
  }

  public plant(opts?: PlantDiagramOptions): this {
    drawPlantDiagram(this, opts);
    return this;
  }

  // ---- Software Engineering / Architecture ----
  public direction(dir: 'RIGHT' | 'DOWN' | 'LEFT' | 'UP'): this {
    getArchState(this).direction = dir;
    return this;
  }

  public node(
    id: string,
    label: string,
    opts?: {
      type?: ArchNodeType;
      sublabel?: string;
      color?: string;
      x?: number;
      y?: number;
      width?: number;
      height?: number;
    }
  ): this {
    registerArchNode(this, id, label, opts);
    return this;
  }

  public edge(
    from: string,
    to: string,
    opts?: {
      weight?: number;
      label?: string;
      style?: 'solid' | 'dashed';
      bidirectional?: boolean;
      color?: string;
    }
  ): this {
    registerArchEdge(this, from, to, opts);
    return this;
  }

  // ---- Data Visualization ----
  public barChart(categories: string[], series: DataSeries[], opts?: BarChartOptions): this {
    drawBarChart(this, categories, series, opts);
    return this;
  }

  public lineChart(xLabels: Array<string | number>, series: DataSeries[], opts?: LineChartOptions): this {
    drawLineChart(this, xLabels, series, opts);
    return this;
  }

  public histogram(counts: number[], opts?: HistogramOptions): this {
    drawHistogram(this, counts, opts);
    return this;
  }

  public heatmap(matrix: number[][], opts?: HeatmapOptions): this {
    drawHeatmap(this, matrix, opts);
    return this;
  }

  public flowSteps(
    steps: Array<string | FlowStep>,
    opts?: { x?: number; y?: number; width?: number; height?: number; direction?: 'horizontal' | 'vertical'; colors?: string[] }
  ): this {
    drawFlowSteps(this, steps, opts);
    return this;
  }

  public compareCards(
    left: CompareCardSpec,
    right: CompareCardSpec,
    opts?: { y?: number; cardWidth?: number; cardHeight?: number; gap?: number }
  ): this {
    drawCompareCards(this, left, right, opts);
    return this;
  }

  public perspective(opts?: { horizonY?: number; vpX?: number; count?: number; color?: string; label?: string }): this {
    drawPerspective(this, opts);
    return this;
  }

  public textureSphere(
    cx?: number,
    cy?: number,
    r?: number,
    opts?: { fill?: string; gridColor?: string; label?: string; showSourceGrid?: boolean }
  ): this {
    drawTextureSphere(this, cx, cy, r, opts);
    return this;
  }

  public pieChart(slices: PieSlice[], opts?: PieChartOptions): this {
    drawPieChart(this, slices, opts);
    return this;
  }

  public bubblePlot(points: BubblePoint[], opts?: BubblePlotOptions): this {
    drawBubblePlot(this, points, opts);
    return this;
  }

  // ---- Geology ----
  public strata(layers: StrataLayer[], opts?: StrataOptions): this {
    drawStrata(this, layers, opts);
    return this;
  }

  public fault(type?: 'normal' | 'reverse' | 'strike-slip', opts?: FaultOptions): this {
    drawFault(this, type, opts);
    return this;
  }

  public earthLayers(cx?: number, cy?: number, r?: number, opts?: { title?: string; showLabels?: boolean }): this {
    drawEarthLayers(this, cx, cy, r, opts);
    return this;
  }

  public geoBlock(
    layers: StrataLayer[],
    opts?: { x?: number; y?: number; width?: number; height?: number; depth?: number; intrusion?: boolean; title?: string }
  ): this {
    drawGeoBlock(this, layers, opts);
    return this;
  }

  public contourMap(
    cx?: number,
    cy?: number,
    opts?: { rings?: number; width?: number; height?: number; interval?: number; baseElevation?: number; title?: string }
  ): this {
    drawContourMap(this, cx, cy, opts);
    return this;
  }

  public async render(): Promise<RenderResult> {
    await flushArchGraph(this);
    return this.toResult();
  }

  public renderSync(): RenderResult {
    flushArchGraphSync(this);
    return this.toResult();
  }
}
