import { AkshaDiagram as BaseDiagram } from './core/canvas.js';
import {
  drawCustomSvg,
  drawEmbedPath,
  drawSchematicFallback,
  type CustomSvgOptions,
  type EmbedPathLayer,
  type EmbedPathOptions,
  type SchematicFallbackOptions,
} from './core/fallback.js';
import type { PointInput, RenderOptions, RenderResult } from './types.js';
import {
  drawBandDiagram,
  drawBattery,
  drawBjtCrossSection,
  drawCapacitor,
  drawCmosInverter,
  drawCurrentSource,
  drawDiode,
  drawFeynman,
  drawFieldLines,
  drawFreeBody,
  drawGround,
  drawIncline,
  drawInductor,
  drawLens,
  drawLogicCircuit,
  drawLogicGate,
  drawMass,
  drawMosfet,
  drawPendulum,
  drawPnJunction,
  drawPulley,
  drawQuantumWell,
  drawRayOptics,
  drawResistor,
  drawSpacetime,
  drawSpring,
  drawTransistor,
  drawVector,
  drawVoltageSource,
  drawWall,
  drawWaveform,
  type BandDiagramOptions,
  type BatteryOptions,
  type BjtCrossSectionOptions,
  type CapacitorOptions,
  type CircuitSourceOptions,
  type CmosInverterOptions,
  type DiodeOptions,
  type FeynmanOptions,
  type FieldLinesOptions,
  type FreeBodyOptions,
  type InclineOptions,
  type InductorOptions,
  type LensOptions,
  type LogicCircuitOptions,
  type LogicGateOptions,
  type MassOptions,
  type MosfetOptions,
  type PendulumOptions,
  type PnJunctionOptions,
  type PulleyOptions,
  type QuantumWellOptions,
  type RayOpticsOptions,
  type ResistorOptions,
  type SpacetimeOptions,
  type SpringOptions,
  type TransistorOptions,
  type VectorOptions,
  type WallOptions,
  type WaveformOptions,
} from './domains/physics.js';
import {
  drawAngleArc,
  drawArea,
  drawAxes,
  drawAxes3D,
  drawCircleGeometry,
  drawCommDiagram,
  drawComplexPlane,
  drawConic,
  drawDistribution,
  drawNumberLine,
  drawPlot,
  drawRiemannSum,
  drawSurface3D,
  drawTangent,
  drawTriangle,
  drawUnitCircle,
  drawVectorField,
  drawVenn,
  type AngleArcOptions,
  type AreaOptions,
  type Axes3DOptions,
  type AxesOptions,
  type CircleGeometryOptions,
  type CommDiagramOptions,
  type ComplexPlaneOptions,
  type ConicOptions,
  type DistributionOptions,
  type NumberLineOptions,
  type PlotOptions,
  type RiemannSumOptions,
  type Surface3DOptions,
  type TangentOptions,
  type TriangleOptions,
  type UnitCircleOptions,
  type VectorFieldOptions,
  type VennOptions,
} from './domains/math.js';
import {
  drawBohrModel,
  drawCrystalLattice,
  drawElectronArrow,
  drawEnergyDiagram,
  drawGalvanicCell,
  drawGlassware,
  drawHybridization,
  drawJablonski,
  drawMoDiagram,
  drawMolecule,
  drawOrbital,
  drawPhaseDiagram,
  drawReactionArrow,
  drawTitrationCurve,
  type BohrOptions,
  type CrystalLatticeOptions,
  type ElectronArrowOptions,
  type EnergyDiagramOptions,
  type GalvanicCellOptions,
  type GlasswareOptions,
  type HybridizationOptions,
  type JablonskiOptions,
  type MoDiagramOptions,
  type MoleculeOptions,
  type OrbitalOptions,
  type PhaseDiagramOptions,
  type ReactionArrowOptions,
  type TitrationCurveOptions,
} from './domains/chem.js';
import {
  drawActionPotential,
  drawAnatomogram,
  drawAnatomy,
  drawBilayer,
  drawDigestiveSystem,
  drawDna,
  drawHumanBrain,
  drawHumanHeart,
  drawLymphaticSystem,
  drawMuscularSystem,
  drawNephron,
  drawNeuron,
  drawPathwayEdge,
  drawPathwayNode,
  drawPlantDiagram,
  drawReproductiveSystem,
  drawRespiratorySystem,
  drawSarcomere,
  drawSkeletalSystem,
  type AnatomogramOrgan,
  type AnatomogramOptions,
  type AnatomyOptions,
  type BilayerOptions,
  type DnaOptions,
  type NeuronOptions,
  type PathwayEdgeOptions,
  type PathwayNodeOptions,
  type PlantDiagramOptions,
  type ReproductiveOptions,
} from './domains/bio.js';
import {
  drawAutomaton,
  drawNeuralNet,
  drawSequenceDiagram,
  flushArchGraph,
  flushArchGraphSync,
  getArchState,
  registerArchEdge,
  registerArchNode,
  type ArchNodeType,
  type FsmOptions,
  type NeuralNetOptions,
  type SequenceDiagramOptions,
} from './domains/arch.js';
import {
  drawBarChart,
  drawBubblePlot,
  drawCompareCards,
  drawFlowSteps,
  drawForestPlot,
  drawHeatmap,
  drawHistogram,
  drawLineChart,
  drawPerspective,
  drawPieChart,
  drawRadarChart,
  drawRidgePlot,
  drawRocCurve,
  drawTextureSphere,
  drawViolinPlot,
  type BarChartOptions,
  type BubblePoint,
  type BubblePlotOptions,
  type CompareCardSpec,
  type DataSeries,
  type FlowStep,
  type ForestPlotOptions,
  type ForestStudy,
  type HeatmapOptions,
  type HistogramOptions,
  type LineChartOptions,
  type PieChartOptions,
  type PieSlice,
  type RadarChartOptions,
  type RadarSeries,
  type RidgePlotOptions,
  type RidgeSeries,
  type RocCurveOptions,
  type RocCurveSeries,
  type ViolinGroup,
  type ViolinPlotOptions,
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
 * Fluent Biology & Anatomy namespace on `diagram.biology` / `diagram.bio`.
 */
export interface BiologyNamespace {
  /** Renders any anatomical system or organ (`'heart'`, `'respiratory'`, `'digestive'`, `'brain'`, `'reproductive'`, `'skeletal'`, `'muscular'`, `'lymphatic'`, `'neuron'`, `'sarcomere'`, `'nephron'`, `'kidney'`, etc.), falling back to an ELK schematic for unknown structures. */
  anatomy: (system: string, opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders an EMBL-EBI theme-mapped organ anatomogram (`'brain' | 'lung' | 'gut' | 'nephron' | 'kidney' | 'liver' | 'pancreas'`). */
  anatomogram: (organ: AnatomogramOrgan, opts?: AnatomogramOptions) => AkshaDiagram;
  /** Renders a Human Heart (4-chamber cross-section when `chambers: true`, or external anterior view when `chambers: false`). */
  heart: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Respiratory System (airway, trachea, bronchial tree, alveoli, diaphragm). */
  respiratory: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Digestive System (oral cavity, esophagus, liver, gallbladder, stomach, pancreas, intestines). */
  digestive: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Brain (mid-sagittal cross-section or lateral cortical lobes via `view: 'lobes'`). */
  brain: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders Male or Female Human Reproductive System (`type: 'female' | 'male'`). */
  reproductive: (opts?: ReproductiveOptions) => AkshaDiagram;
  /** Renders the Anterior Human Skeletal System. */
  skeletal: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders Anterior or Posterior (`view: 'posterior'`) Human Muscular System. */
  muscular: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Lymphatic & Immune System. */
  lymphatic: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Urinary & Excretory System (kidneys, ureters, bladder, urethra). */
  urinary: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders the Human Endocrine System (pituitary, thyroid, adrenals, pancreas, gonads). */
  endocrine: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders Human Skin cross-section (Integumentary system). */
  integumentary: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders Human Sensory Organs (Eye, Ear, Olfactory, Tongue). */
  sensory: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders Botanical & Cellular diagrams (`'cell' | 'animal-cell' | 'cell-comparison' | 'leaf' | 'flower' | 'root' | 'photosynthesis'`). */
  plant: (typeOrOpts?: PlantDiagramOptions['type'] | PlantDiagramOptions, opts?: PlantDiagramOptions) => AkshaDiagram;
  /** Renders a Multipolar Neuron & Chemical Synapse inset. */
  neuron: (opts?: NeuronOptions) => AkshaDiagram;
  /** Renders Sarcomere striated muscle ultrastructure. */
  sarcomere: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders a Hodgkin–Huxley neuronal Action Potential & conductances. */
  actionPotential: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders a Renal Nephron & Countercurrent Loop. */
  nephron: (opts?: AnatomyOptions) => AkshaDiagram;
  /** Renders a Phospholipid Bilayer along `from -> to`. */
  bilayer: (from: PointInput, to: PointInput, opts?: BilayerOptions) => AkshaDiagram;
  /** Renders a DNA double helix. */
  dna: (x: number, y: number, length?: number, turns?: number, opts?: DnaOptions) => AkshaDiagram;
  /** Registers and draws a metabolic/signaling pathway node. */
  pathwayNode: (id: string, label: string, opts?: PathwayNodeOptions) => AkshaDiagram;
  /** Connects two pathway nodes or points with activation/inhibition arrows. */
  pathwayEdge: (from: string | PointInput, to: string | PointInput, opts?: PathwayEdgeOptions) => AkshaDiagram;
}

/**
 * Fluent Physics namespace on `diagram.physics`.
 */
export interface PhysicsNamespace {
  /** Renders a parameterized Free-Body Diagram (`'incline' | 'block' | 'hanging' | 'pulley'`). */
  freeBody: (opts?: FreeBodyOptions) => AkshaDiagram;
  /** Renders Ray Optics diagrams (`'convex-lens' | 'concave-lens' | 'concave-mirror' | 'convex-mirror' | 'prism'`). */
  rayOptics: (opts?: RayOpticsOptions) => AkshaDiagram;
  /** Renders periodic, damped, standing, or superimposed waveforms. */
  waveform: (opts?: WaveformOptions) => AkshaDiagram;
  /** Renders Electric or Magnetic field line configurations. */
  fieldLines: (opts?: FieldLinesOptions) => AkshaDiagram;
  wall: (x: number, y: number, length: number, opts?: WallOptions) => AkshaDiagram;
  spring: (from: PointInput, to: PointInput, coils?: number, opts?: SpringOptions) => AkshaDiagram;
  mass: (x: number, y: number, w?: number, h?: number, opts?: MassOptions) => AkshaDiagram;
  pulley: (cx: number, cy: number, r?: number, opts?: PulleyOptions) => AkshaDiagram;
  incline: (angleDeg?: number, opts?: InclineOptions) => AkshaDiagram;
  vector: (from: PointInput, to: PointInput, label?: string, color?: string, opts?: VectorOptions) => AkshaDiagram;
  resistor: (from: PointInput, to: PointInput, opts?: ResistorOptions) => AkshaDiagram;
  capacitor: (from: PointInput, to: PointInput, opts?: CapacitorOptions) => AkshaDiagram;
  battery: (from: PointInput, to: PointInput, opts?: BatteryOptions) => AkshaDiagram;
  inductor: (from: PointInput, to: PointInput, opts?: InductorOptions) => AkshaDiagram;
  voltageSource: (from: PointInput, to: PointInput, opts?: CircuitSourceOptions) => AkshaDiagram;
  currentSource: (from: PointInput, to: PointInput, opts?: { label?: string; stroke?: string; color?: string }) => AkshaDiagram;
  ground: (x: number, y: number, opts?: { stroke?: string; color?: string; label?: string }) => AkshaDiagram;
  lens: (x: number, y: number, opts?: LensOptions) => AkshaDiagram;
  pendulum: (pivotX?: number, pivotY?: number, opts?: PendulumOptions) => AkshaDiagram;
  feynman: (opts?: FeynmanOptions) => AkshaDiagram;
  quantumWell: (opts?: QuantumWellOptions) => AkshaDiagram;
  spacetime: (opts?: SpacetimeOptions) => AkshaDiagram;
}

/**
 * Fluent Chemistry namespace on `diagram.chemistry` / `diagram.chem`.
 */
export interface ChemistryNamespace {
  /** Renders a 2D molecular structure from a SMILES string via OpenChemLib. */
  molecule: (smiles: string, x?: number, y?: number, scale?: number, label?: string, opts?: MoleculeOptions) => AkshaDiagram;
  /** Renders a Bohr atomic shell model (`element`, `atomicNumber`, or custom `shells`). */
  bohr: (opts?: BohrOptions) => AkshaDiagram;
  /** Renders $sp, sp^2, sp^3$ orbital hybridization geometry & energy mixing. */
  hybridization: (opts?: HybridizationOptions) => AkshaDiagram;
  /** Renders a Galvanic or Electrolytic electrochemical cell. */
  galvanicCell: (opts?: GalvanicCellOptions) => AkshaDiagram;
  /** Renders laboratory glassware setups (`'titration' | 'distillation' | 'beaker' | 'erlenmeyer' | 'round-bottom'`). */
  glassware: (opts?: GlasswareOptions) => AkshaDiagram;
  reactionArrow: (from: PointInput, to: PointInput, opts?: ReactionArrowOptions) => AkshaDiagram;
  electronArrow: (from: PointInput, to: PointInput, opts?: ElectronArrowOptions) => AkshaDiagram;
  orbital: (x?: number, y?: number, opts?: OrbitalOptions) => AkshaDiagram;
  energyDiagram: (opts?: EnergyDiagramOptions) => AkshaDiagram;
  titrationCurve: (opts?: TitrationCurveOptions) => AkshaDiagram;
  moDiagram: (opts?: MoDiagramOptions) => AkshaDiagram;
  jablonski: (opts?: JablonskiOptions) => AkshaDiagram;
  phaseDiagram: (opts?: PhaseDiagramOptions) => AkshaDiagram;
  crystalLattice: (opts?: CrystalLatticeOptions) => AkshaDiagram;
}

/**
 * Fluent Mathematics namespace on `diagram.mathematics` / `diagram.maths`.
 */
export interface MathematicsNamespace {
  axes: (opts?: AxesOptions) => AkshaDiagram;
  axes3d: (opts?: Axes3DOptions) => AkshaDiagram;
  plot: (fnExpr: string, opts?: PlotOptions) => AkshaDiagram;
  area: (fnExpr: string, from?: number, to?: number, opts?: AreaOptions) => AkshaDiagram;
  riemannSum: (fnExpr?: string, from?: number, to?: number, opts?: RiemannSumOptions) => AkshaDiagram;
  tangent: (fnExpr: string, at: number, opts?: TangentOptions) => AkshaDiagram;
  unitCircle: (opts?: UnitCircleOptions) => AkshaDiagram;
  triangle: (A: PointInput, B: PointInput, C: PointInput, opts?: TriangleOptions) => AkshaDiagram;
  circleGeometry: (opts?: CircleGeometryOptions) => AkshaDiagram;
  angleArc: (vertex: PointInput, p1: PointInput, p2: PointInput, opts?: AngleArcOptions) => AkshaDiagram;
  venn: (opts?: VennOptions) => AkshaDiagram;
  numberLine: (opts?: NumberLineOptions) => AkshaDiagram;
  conic: (opts?: ConicOptions) => AkshaDiagram;
  vectorField: (fnP?: string, fnQ?: string, opts?: VectorFieldOptions) => AkshaDiagram;
  surface3d: (fnExpr?: string, opts?: Surface3DOptions) => AkshaDiagram;
  complexPlane: (opts?: ComplexPlaneOptions) => AkshaDiagram;
  distribution: (opts?: DistributionOptions) => AkshaDiagram;
  commDiagram: (opts?: CommDiagramOptions) => AkshaDiagram;
}

/**
 * Fluent Semiconductors namespace on `diagram.semiconductors` / `diagram.semi`.
 */
export interface SemiconductorsNamespace {
  /** Renders a P–N Junction Diode cross-section with bias-modulated depletion region. */
  pnJunction: (opts?: PnJunctionOptions) => AkshaDiagram;
  /** Renders a planar BJT (`'npn' | 'pnp'`) device cross-section. */
  bjt: (opts?: BjtCrossSectionOptions) => AkshaDiagram;
  /** Renders a MOSFET (`'nmos' | 'pmos'`) device cross-section with `bias: 'cutoff' | 'linear' | 'saturation'`. */
  mosfet: (opts?: MosfetOptions) => AkshaDiagram;
  /** Renders an n-well CMOS Inverter cross-section. */
  cmosInverter: (opts?: CmosInverterOptions) => AkshaDiagram;
  /** Renders Energy Band Diagrams (`'pn' | 'mos' | 'hetero' | 'bulk'`). */
  bandDiagram: (opts?: BandDiagramOptions) => AkshaDiagram;
  /** Renders a schematic Diode symbol. */
  diode: (from: PointInput, to: PointInput, opts?: DiodeOptions) => AkshaDiagram;
  /** Renders a schematic BJT/MOSFET Transistor symbol. */
  transistor: (x: number, y: number, opts?: TransistorOptions) => AkshaDiagram;
  /** Renders a single ANSI Digital Logic Gate symbol. */
  logicGate: (x: number, y: number, opts?: LogicGateOptions) => AkshaDiagram;
  /** Renders a multi-gate Logic Circuit routed automatically via `elkjs`. */
  logicCircuit: (opts?: LogicCircuitOptions) => AkshaDiagram;
}

/**
 * Fluent TypeScript API (`new AkshaDiagram()` or `await AkshaDiagram.create()`) providing all
 * core primitives, namespaced STEM builders (`.biology`, `.physics`, `.chemistry`, `.mathematics`, `.semiconductors`),
 * custom SVG injection (`.customSvg()`, `.embedPath()`), and `elkjs` schematic fallbacks.
 */
export class AkshaDiagram extends BaseDiagram {
  private _biologyNs?: BiologyNamespace;
  private _physicsNs?: PhysicsNamespace;
  private _chemNs?: ChemistryNamespace;
  private _mathNs?: MathematicsNamespace;
  private _semiNs?: SemiconductorsNamespace;

  /**
   * Asynchronously creates an `AkshaDiagram` instance (ensuring `svgdom` is initialized in Node SSR).
   */
  public static async create(options: RenderOptions = {}): Promise<AkshaDiagram> {
    const doc = await ensureSvgDocument();
    return new AkshaDiagram(options, doc);
  }

  /**
   * Ergonomic Biology & Anatomy namespace (`diagram.biology.anatomy('heart', { ... })`).
   */
  public get biology(): BiologyNamespace {
    if (!this._biologyNs) {
      this._biologyNs = {
        anatomy: (system, opts) => this.anatomy(system, opts),
        anatomogram: (organ, opts) => this.anatomogram(organ, opts),
        heart: (opts) => this.heart(opts),
        respiratory: (opts) => this.respiratory(opts),
        digestive: (opts) => this.digestive(opts),
        brain: (opts) => this.brain(opts),
        reproductive: (opts) => this.reproductive(opts),
        skeletal: (opts) => this.skeletal(opts),
        muscular: (opts) => this.muscular(opts),
        lymphatic: (opts) => this.lymphatic(opts),
        urinary: (opts) => this.urinary(opts),
        endocrine: (opts) => this.endocrine(opts),
        integumentary: (opts) => this.integumentary(opts),
        sensory: (opts) => this.sensory(opts),
        plant: (typeOrOpts, opts) =>
          typeof typeOrOpts === 'string'
            ? this.plant({ ...(opts ?? {}), type: typeOrOpts })
            : this.plant(typeOrOpts),
        neuron: (opts) => this.neuron(opts),
        sarcomere: (opts) => this.sarcomere(opts),
        actionPotential: (opts) => this.actionPotential(opts),
        nephron: (opts) => this.nephron(opts),
        bilayer: (from, to, opts) => this.bilayer(from, to, opts),
        dna: (x, y, length, turns, opts) => this.dna(x, y, length, turns, opts),
        pathwayNode: (id, label, opts) => this.pathwayNode(id, label, opts),
        pathwayEdge: (from, to, opts) => this.pathwayEdge(from, to, opts),
      };
    }
    return this._biologyNs;
  }

  /** Alias for `diagram.biology`. */
  public get bio(): BiologyNamespace {
    return this.biology;
  }

  /**
   * Ergonomic Physics namespace (`diagram.physics.rayOptics({ ... })`, `diagram.physics.freeBody({ ... })`).
   */
  public get physics(): PhysicsNamespace {
    if (!this._physicsNs) {
      this._physicsNs = {
        freeBody: (opts) => this.freeBody(opts),
        rayOptics: (opts) => this.rayOptics(opts),
        waveform: (opts) => this.waveform(opts),
        fieldLines: (opts) => this.fieldLines(opts),
        wall: (x, y, length, opts) => this.wall(x, y, length, opts),
        spring: (from, to, coils, opts) => this.spring(from, to, coils, opts),
        mass: (x, y, w, h, opts) => this.mass(x, y, w, h, opts),
        pulley: (cx, cy, r, opts) => this.pulley(cx, cy, r, opts),
        incline: (angleDeg, opts) => this.incline(angleDeg, opts),
        vector: (from, to, label, color, opts) => this.vector(from, to, label, color, opts),
        resistor: (from, to, opts) => this.resistor(from, to, opts),
        capacitor: (from, to, opts) => this.capacitor(from, to, opts),
        battery: (from, to, opts) => this.battery(from, to, opts),
        inductor: (from, to, opts) => this.inductor(from, to, opts),
        voltageSource: (from, to, opts) => this.voltageSource(from, to, opts),
        currentSource: (from, to, opts) => this.currentSource(from, to, opts),
        ground: (x, y, opts) => this.ground(x, y, opts),
        lens: (x, y, opts) => this.lens(x, y, opts),
        pendulum: (pivotX, pivotY, opts) => this.pendulum(pivotX, pivotY, opts),
        feynman: (opts) => this.feynman(opts),
        quantumWell: (opts) => this.quantumWell(opts),
        spacetime: (opts) => this.spacetime(opts),
      };
    }
    return this._physicsNs;
  }

  /**
   * Ergonomic Chemistry namespace (`diagram.chemistry.bohr({ element: 'C' })`).
   */
  public get chemistry(): ChemistryNamespace {
    if (!this._chemNs) {
      this._chemNs = {
        molecule: (smiles, x, y, scale, label, opts) => this.molecule(smiles, x, y, scale, label, opts),
        bohr: (opts) => this.bohr(opts),
        hybridization: (opts) => this.hybridization(opts),
        galvanicCell: (opts) => this.galvanicCell(opts),
        glassware: (opts) => this.glassware(opts),
        reactionArrow: (from, to, opts) => this.reactionArrow(from, to, opts),
        electronArrow: (from, to, opts) => this.electronArrow(from, to, opts),
        orbital: (x, y, opts) => this.orbital(x, y, opts),
        energyDiagram: (opts) => this.energyDiagram(opts),
        titrationCurve: (opts) => this.titrationCurve(opts),
        moDiagram: (opts) => this.moDiagram(opts),
        jablonski: (opts) => this.jablonski(opts),
        phaseDiagram: (opts) => this.phaseDiagram(opts),
        crystalLattice: (opts) => this.crystalLattice(opts),
      };
    }
    return this._chemNs;
  }

  /** Alias for `diagram.chemistry`. */
  public get chem(): ChemistryNamespace {
    return this.chemistry;
  }

  /**
   * Ergonomic Mathematics namespace (`diagram.mathematics.unitCircle({ angleDeg: 45 })`).
   * Note: `diagram.math(x, y, tex)` remains the LaTeX SVG path primitive.
   */
  public get mathematics(): MathematicsNamespace {
    if (!this._mathNs) {
      this._mathNs = {
        axes: (opts) => this.axes(opts),
        axes3d: (opts) => this.axes3d(opts),
        plot: (fnExpr, opts) => this.plot(fnExpr, opts),
        area: (fnExpr, from, to, opts) => this.area(fnExpr, from, to, opts),
        riemannSum: (fnExpr, from, to, opts) => this.riemannSum(fnExpr, from, to, opts),
        tangent: (fnExpr, at, opts) => this.tangent(fnExpr, at, opts),
        unitCircle: (opts) => this.unitCircle(opts),
        triangle: (A, B, C, opts) => this.triangle(A, B, C, opts),
        circleGeometry: (opts) => this.circleGeometry(opts),
        angleArc: (vertex, p1, p2, opts) => this.angleArc(vertex, p1, p2, opts),
        venn: (opts) => this.venn(opts),
        numberLine: (opts) => this.numberLine(opts),
        conic: (opts) => this.conic(opts),
        vectorField: (fnP, fnQ, opts) => this.vectorField(fnP, fnQ, opts),
        surface3d: (fnExpr, opts) => this.surface3d(fnExpr, opts),
        complexPlane: (opts) => this.complexPlane(opts),
        distribution: (opts) => this.distribution(opts),
        commDiagram: (opts) => this.commDiagram(opts),
      };
    }
    return this._mathNs;
  }

  /** Alias for `diagram.mathematics`. */
  public get maths(): MathematicsNamespace {
    return this.mathematics;
  }

  /**
   * Ergonomic Semiconductors namespace (`diagram.semiconductors.mosfet({ type: 'nmos', bias: 'saturation' })`).
   */
  public get semiconductors(): SemiconductorsNamespace {
    if (!this._semiNs) {
      this._semiNs = {
        pnJunction: (opts) => this.pnJunction(opts),
        bjt: (opts) => this.bjt(opts),
        mosfet: (opts) => this.mosfet(opts),
        cmosInverter: (opts) => this.cmosInverter(opts),
        bandDiagram: (opts) => this.bandDiagram(opts),
        diode: (from, to, opts) => this.diode(from, to, opts),
        transistor: (x, y, opts) => this.transistor(x, y, opts),
        logicGate: (x, y, opts) => this.logicGate(x, y, opts),
        logicCircuit: (opts) => this.logicCircuit(opts),
      };
    }
    return this._semiNs;
  }

  /** Alias for `diagram.semiconductors`. */
  public get semi(): SemiconductorsNamespace {
    return this.semiconductors;
  }

  // ---- Fallback & Custom SVG Pipeline ----

  /**
   * Safely injects external `<svg>` markup or fragments, automatically wrapping them
   * with `aksha-diagrams` theme tokens, optional coordinate grids, and callout annotations.
   */
  public customSvg(svgMarkup: string, opts?: CustomSvgOptions): this {
    drawCustomSvg(this, svgMarkup, opts);
    return this;
  }

  /**
   * Wraps raw SVG `<path>` data (`d` string or themed layer array) with `aksha-diagrams`
   * theme tokens, optional coordinate grids, region highlighting, and callouts.
   */
  public embedPath(pathData: string | EmbedPathLayer | Array<string | EmbedPathLayer>, opts?: EmbedPathOptions): this {
    drawEmbedPath(this, pathData, opts);
    return this;
  }

  /**
   * Renders an `elkjs`-routed schematic node-edge flow diagram as a graceful fallback
   * when a specialized domain illustration is unavailable.
   */
  public schematicFallback(opts?: SchematicFallbackOptions): this {
    drawSchematicFallback(this, opts);
    return this;
  }

  // ---- Physics ----

  /** Draws a structural wall with 45° hatching. */
  public wall(x: number, y: number, length: number, opts?: WallOptions): this {
    drawWall(this, x, y, length, opts);
    return this;
  }

  /** Draws a mechanical spring between `from` and `to`. */
  public spring(from: PointInput, to: PointInput, coils = 8, opts?: SpringOptions): this {
    drawSpring(this, from, to, coils, opts);
    return this;
  }

  /** Draws a mass block centered/positioned at `(x, y)` with dimensions `w × h`. */
  public mass(x: number, y: number, w = 64, h = 48, opts?: MassOptions): this {
    drawMass(this, x, y, w, h, opts);
    return this;
  }

  /** Alias for `mass()`. */
  public box(x: number, y: number, w = 64, h = 48, opts?: MassOptions): this {
    drawMass(this, x, y, w, h, opts);
    return this;
  }

  /** Draws a grooved pulley wheel with mounting bracket. */
  public pulley(cx: number, cy: number, r = 24, opts?: PulleyOptions): this {
    drawPulley(this, cx, cy, r, opts);
    return this;
  }

  /** Draws a right-triangle inclined plane with base hatching and angle arc. */
  public incline(angleDeg = 30, opts?: InclineOptions): this {
    drawIncline(this, angleDeg, opts);
    return this;
  }

  /** Draws a physics vector arrow with auto-offset perpendicular label. */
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

  /** Draws a parameterized Free-Body Diagram (`incline`, `block`, `hanging`, `pulley`). */
  public freeBody(opts?: FreeBodyOptions): this {
    drawFreeBody(this, opts);
    return this;
  }

  /** Draws Ray Optics diagrams (lenses, spherical mirrors, and dispersive prisms). */
  public rayOptics(opts?: RayOpticsOptions): this {
    drawRayOptics(this, opts);
    return this;
  }

  /** Draws an IEEE zigzag resistor along `from -> to`. */
  public resistor(from: PointInput, to: PointInput, opts?: ResistorOptions): this {
    drawResistor(this, from, to, opts);
    return this;
  }

  /** Draws a parallel-plate capacitor along `from -> to`. */
  public capacitor(from: PointInput, to: PointInput, opts?: CapacitorOptions): this {
    drawCapacitor(this, from, to, opts);
    return this;
  }

  /** Draws an optical thin lens (`convex` or `concave`). */
  public lens(x: number, y: number, opts?: LensOptions): this {
    drawLens(this, x, y, opts);
    return this;
  }

  /** Draws a DC battery symbol along `from -> to`. */
  public battery(from: PointInput, to: PointInput, opts?: BatteryOptions): this {
    drawBattery(this, from, to, opts);
    return this;
  }

  /** Draws an inductor / solenoid coil along `from -> to`. */
  public inductor(from: PointInput, to: PointInput, opts?: InductorOptions): this {
    drawInductor(this, from, to, opts);
    return this;
  }

  /** Draws an independent AC or DC voltage source symbol along `from -> to`. */
  public voltageSource(from: PointInput, to: PointInput, opts?: CircuitSourceOptions): this {
    drawVoltageSource(this, from, to, opts);
    return this;
  }

  /** Draws an independent current source symbol along `from -> to`. */
  public currentSource(
    from: PointInput,
    to: PointInput,
    opts?: { label?: string; stroke?: string; color?: string }
  ): this {
    drawCurrentSource(this, from, to, opts);
    return this;
  }

  /** Draws a reference earth/ground symbol descending from `(x, y)`. */
  public ground(x: number, y: number, opts?: { stroke?: string; color?: string; label?: string }): this {
    drawGround(this, x, y, opts);
    return this;
  }

  /** Draws a periodic, damped, standing, or superimposed waveform. */
  public waveform(opts?: WaveformOptions): this {
    drawWaveform(this, opts);
    return this;
  }

  /** Draws electric or magnetic field line visualizations. */
  public fieldLines(opts?: FieldLinesOptions): this {
    drawFieldLines(this, opts);
    return this;
  }

  /** Draws a semiconductor diode symbol (`pn`, `zener`, `led`, `photodiode`). */
  public diode(from: PointInput, to: PointInput, opts?: DiodeOptions): this {
    drawDiode(this, from, to, opts);
    return this;
  }

  /** Draws a schematic BJT (`npn`, `pnp`) or MOSFET (`nmos`, `pmos`) symbol. */
  public transistor(x: number, y: number, opts?: TransistorOptions): this {
    drawTransistor(this, x, y, opts);
    return this;
  }

  /** Draws a single ANSI digital logic gate. */
  public logicGate(x: number, y: number, opts?: LogicGateOptions): this {
    drawLogicGate(this, x, y, opts);
    return this;
  }

  /** Draws a multi-gate digital logic circuit routed via `elkjs`. */
  public logicCircuit(opts?: LogicCircuitOptions): this {
    drawLogicCircuit(this, opts);
    return this;
  }

  /** Draws a P–N junction diode cross-section with bias-modulated depletion region. */
  public pnJunction(opts?: PnJunctionOptions): this {
    drawPnJunction(this, opts);
    return this;
  }

  /** Draws a planar BJT (`npn` or `pnp`) device cross-section. */
  public bjt(opts?: BjtCrossSectionOptions): this {
    drawBjtCrossSection(this, opts);
    return this;
  }

  /** Draws a planar MOSFET (`nmos` or `pmos`) cross-section with channel pinch-off. */
  public mosfet(opts?: MosfetOptions): this {
    drawMosfet(this, opts);
    return this;
  }

  /** Draws an n-well CMOS inverter device cross-section. */
  public cmosInverter(opts?: CmosInverterOptions): this {
    drawCmosInverter(this, opts);
    return this;
  }

  /** Draws a simple pendulum displaced by `angleDeg`. */
  public pendulum(pivotX?: number, pivotY?: number, opts?: PendulumOptions): this {
    drawPendulum(this, pivotX, pivotY, opts);
    return this;
  }

  /** Draws QFT Feynman diagrams (`qed`, `compton`, `pair`, `beta`, `higgs`). */
  public feynman(opts?: FeynmanOptions): this {
    drawFeynman(this, opts);
    return this;
  }

  /** Draws Quantum Mechanics potential wells & tunneling barriers. */
  public quantumWell(opts?: QuantumWellOptions): this {
    drawQuantumWell(this, opts);
    return this;
  }

  /** Draws semiconductor energy band diagrams (`pn`, `mos`, `hetero`, `bulk`). */
  public bandDiagram(opts?: BandDiagramOptions): this {
    drawBandDiagram(this, opts);
    return this;
  }

  /** Draws Minkowski spacetime light cones and Lorentz-boosted axes. */
  public spacetime(opts?: SpacetimeOptions): this {
    drawSpacetime(this, opts);
    return this;
  }

  // ---- Mathematics ----

  /** Initializes a 2D Cartesian coordinate context (`d3-scale`) for plots, integrals, and tangents. */
  public axes(opts?: AxesOptions): this {
    drawAxes(this, opts);
    return this;
  }

  /** Draws an isometric 3D Cartesian coordinate system with optional vectors. */
  public axes3d(opts?: Axes3DOptions): this {
    drawAxes3D(this, opts);
    return this;
  }

  /** Evaluates and plots a mathematical expression `fnExpr` via `mathjs`. */
  public plot(fnExpr: string, opts?: PlotOptions): this {
    drawPlot(this, fnExpr, opts);
    return this;
  }

  /** Shades a definite integral region under `fnExpr` between `from` and `to`. */
  public area(fnExpr: string, from?: number, to?: number, opts?: AreaOptions): this {
    drawArea(this, fnExpr, from, to, opts);
    return this;
  }

  /** Draws a Riemann sum / trapezoidal numerical integration visualization. */
  public riemannSum(fnExpr?: string, from?: number, to?: number, opts?: RiemannSumOptions): this {
    drawRiemannSum(this, fnExpr, from, to, opts);
    return this;
  }

  /** Computes symbolic derivative via `mathjs` and draws the tangent line at `x = at`. */
  public tangent(fnExpr: string, at: number, opts?: TangentOptions): this {
    drawTangent(this, fnExpr, at, opts);
    return this;
  }

  /** Draws a calibrated Trigonometric Unit Circle with $\cos\theta$, $\sin\theta$, and $\tan\theta$ projections. */
  public unitCircle(opts?: UnitCircleOptions): this {
    drawUnitCircle(this, opts);
    return this;
  }

  /** Draws a triangle with optional interior angle arcs and vertex labels. */
  public triangle(A: PointInput, B: PointInput, C: PointInput, opts?: TriangleOptions): this {
    drawTriangle(this, A, B, C, opts);
    return this;
  }

  /** Draws Euclidean circle geometry theorems (inscribed angle, tangent-radius, chord bisector, secant-tangent). */
  public circleGeometry(opts?: CircleGeometryOptions): this {
    drawCircleGeometry(this, opts);
    return this;
  }

  /** Draws an interior angle arc or 90° right-angle indicator. */
  public angleArc(
    vertex: PointInput,
    p1: PointInput,
    p2: PointInput,
    opts?: AngleArcOptions
  ): this {
    drawAngleArc(this, vertex, p1, p2, opts);
    return this;
  }

  /** Draws a 2-set or 3-set Venn diagram inside a universal set box. */
  public venn(opts?: VennOptions): this {
    drawVenn(this, opts);
    return this;
  }

  /** Draws a real number line with open/closed interval endpoints. */
  public numberLine(opts?: NumberLineOptions): this {
    drawNumberLine(this, opts);
    return this;
  }

  /** Draws a conic section (`ellipse`, `parabola`, `hyperbola`) with foci & asymptotes. */
  public conic(opts?: ConicOptions): this {
    drawConic(this, opts);
    return this;
  }

  /** Draws a 2D vector field and RK4 phase portrait streamlines. */
  public vectorField(fnP?: string, fnQ?: string, opts?: VectorFieldOptions): this {
    drawVectorField(this, fnP, fnQ, opts);
    return this;
  }

  /** Draws a 3D isometric surface mesh with Viridis height shading. */
  public surface3d(fnExpr?: string, opts?: Surface3DOptions): this {
    drawSurface3D(this, fnExpr, opts);
    return this;
  }

  /** Draws an Argand complex plane with roots of unity and poles/zeros. */
  public complexPlane(opts?: ComplexPlaneOptions): this {
    drawComplexPlane(this, opts);
    return this;
  }

  /** Draws continuous probability density functions (`normal`, `student-t`, `chi2`). */
  public distribution(opts?: DistributionOptions): this {
    drawDistribution(this, opts);
    return this;
  }

  /** Draws a category theory / abstract algebra commutative diagram. */
  public commDiagram(opts?: CommDiagramOptions): this {
    drawCommDiagram(this, opts);
    return this;
  }

  // ---- Chemistry ----

  /** Converts a SMILES string into a theme-aware 2D molecular structure via OpenChemLib. */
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

  /** Draws a Bohr atomic shell model. */
  public bohr(opts?: BohrOptions): this {
    drawBohrModel(this, opts);
    return this;
  }

  /** Draws $sp, sp^2, sp^3$ orbital hybridization geometry and energy-level mixing. */
  public hybridization(opts?: HybridizationOptions): this {
    drawHybridization(this, opts);
    return this;
  }

  /** Draws an electrochemical / galvanic (or electrolytic) half-cell apparatus. */
  public galvanicCell(opts?: GalvanicCellOptions): this {
    drawGalvanicCell(this, opts);
    return this;
  }

  /** Draws chemistry lab glassware setups (`titration`, `distillation`, `beaker`, `erlenmeyer`, `round-bottom`). */
  public glassware(opts?: GlasswareOptions): this {
    drawGlassware(this, opts);
    return this;
  }

  /** Draws a chemical reaction arrow (forward or reversible equilibrium). */
  public reactionArrow(
    from: PointInput,
    to: PointInput,
    opts?: ReactionArrowOptions
  ): this {
    drawReactionArrow(this, from, to, opts);
    return this;
  }

  /** Draws a curved organic reaction mechanism electron-pushing arrow. */
  public electronArrow(
    from: PointInput,
    to: PointInput,
    opts?: ElectronArrowOptions
  ): this {
    drawElectronArrow(this, from, to, opts);
    return this;
  }

  /** Draws an atomic or hybrid orbital wave-phase lobe diagram. */
  public orbital(x?: number, y?: number, opts?: OrbitalOptions): this {
    drawOrbital(this, x, y, opts);
    return this;
  }

  /** Draws a reaction coordinate potential energy profile ($E_a$, $\Delta H$). */
  public energyDiagram(opts?: EnergyDiagramOptions): this {
    drawEnergyDiagram(this, opts);
    return this;
  }

  /** Draws an acid–base pH titration curve with equivalence point marker. */
  public titrationCurve(opts?: TitrationCurveOptions): this {
    drawTitrationCurve(this, opts);
    return this;
  }

  /** Draws a Molecular Orbital (MO) energy diagram (`H2`, `N2`, `O2`, `F2`, `CO`, `NO`). */
  public moDiagram(opts?: MoDiagramOptions): this {
    drawMoDiagram(this, opts);
    return this;
  }

  /** Draws a photophysical Jablonski state diagram. */
  public jablonski(opts?: JablonskiOptions): this {
    drawJablonski(this, opts);
    return this;
  }

  /** Draws a $P$–$T$ thermodynamic phase diagram (`CO2` or `H2O`). */
  public phaseDiagram(opts?: PhaseDiagramOptions): this {
    drawPhaseDiagram(this, opts);
    return this;
  }

  /** Draws a 3D cubic crystal lattice unit cell (`sc`, `bcc`, `fcc`). */
  public crystalLattice(opts?: CrystalLatticeOptions): this {
    drawCrystalLattice(this, opts);
    return this;
  }

  // ---- Biology ----

  /** Unified Biology & Anatomy builder with `elkjs` schematic fallback for unknown systems. */
  public anatomy(system: string, opts?: AnatomyOptions): this {
    drawAnatomy(this, system, opts);
    return this;
  }

  /** Renders an EMBL-EBI theme-mapped organ anatomogram (`brain`, `lung`, `gut`, `nephron`, `kidney`, `liver`, `pancreas`). */
  public anatomogram(organ: AnatomogramOrgan, opts?: AnatomogramOptions): this {
    drawAnatomogram(this, organ, opts);
    return this;
  }

  /** Draws a phospholipid bilayer along `from -> to`. */
  public bilayer(from: PointInput, to: PointInput, opts?: BilayerOptions): this {
    drawBilayer(this, from, to, opts);
    return this;
  }

  /** Draws a DNA double helix with complementary base pairs. */
  public dna(x: number, y: number, length = 260, turns = 3, opts?: DnaOptions): this {
    drawDna(this, x, y, length, turns, opts);
    return this;
  }

  /** Registers and draws a signaling/metabolic pathway node. */
  public pathwayNode(id: string, label: string, opts?: PathwayNodeOptions): this {
    drawPathwayNode(this, id, label, opts);
    return this;
  }

  /** Draws an activation (`->`) or inhibition (`-|`) pathway edge. */
  public pathwayEdge(
    from: string | PointInput,
    to: string | PointInput,
    opts?: PathwayEdgeOptions
  ): this {
    drawPathwayEdge(this, from, to, opts);
    return this;
  }

  /** Draws the Human Heart (4-chamber cross-section or external surface view). */
  public heart(opts?: AnatomyOptions): this {
    drawHumanHeart(this, opts);
    return this;
  }

  /** Draws the Human Respiratory System. */
  public respiratory(opts?: AnatomyOptions): this {
    drawRespiratorySystem(this, opts);
    return this;
  }

  /** Draws the Human Digestive System. */
  public digestive(opts?: AnatomyOptions): this {
    drawDigestiveSystem(this, opts);
    return this;
  }

  /** Draws the Human Brain (mid-sagittal cross-section or lateral cortical lobes). */
  public brain(opts?: AnatomyOptions): this {
    drawHumanBrain(this, opts);
    return this;
  }

  /** Draws Male or Female Human Reproductive System. */
  public reproductive(opts?: ReproductiveOptions): this {
    drawReproductiveSystem(this, opts);
    return this;
  }

  /** Draws the Anterior Human Skeletal System. */
  public skeletal(opts?: AnatomyOptions): this {
    drawSkeletalSystem(this, opts);
    return this;
  }

  /** Draws Anterior or Posterior Human Muscular System. */
  public muscular(opts?: AnatomyOptions): this {
    drawMuscularSystem(this, opts);
    return this;
  }

  /** Draws the Human Lymphatic & Immune System. */
  public lymphatic(opts?: AnatomyOptions): this {
    drawLymphaticSystem(this, opts);
    return this;
  }

  /** Draws the Human Urinary & Excretory System. */
  public urinary(opts?: AnatomyOptions): this {
    drawAnatomy(this, 'human-urinary-system', opts);
    return this;
  }

  /** Draws the Human Endocrine System. */
  public endocrine(opts?: AnatomyOptions): this {
    drawAnatomy(this, 'human-endocrine-system', opts);
    return this;
  }

  /** Draws the Human Skin & Integumentary System. */
  public integumentary(opts?: AnatomyOptions): this {
    drawAnatomy(this, 'human-skin', opts);
    return this;
  }

  /** Draws Human Sensory Organs (Eye default, or pass `{ view: 'ear' }` / use `anatomy('human-ear')`). */
  public sensory(opts?: AnatomyOptions): this {
    drawAnatomy(this, 'human-eye', opts);
    return this;
  }

  /** Draws Botanical & Cellular diagrams (`cell`, `animal-cell`, `cell-comparison`, `leaf`, `flower`, `root`, `photosynthesis`). */
  public plant(opts?: PlantDiagramOptions): this {
    drawPlantDiagram(this, opts);
    return this;
  }

  /** Draws a Multipolar Motor Neuron & Chemical Synapse inset. */
  public neuron(opts?: NeuronOptions): this {
    drawNeuron(this, opts);
    return this;
  }

  /** Draws Sarcomere striated muscle ultrastructure. */
  public sarcomere(opts?: AnatomyOptions): this {
    drawSarcomere(this, opts);
    return this;
  }

  /** Draws a Hodgkin–Huxley Neuronal Action Potential & Ion Conductance plot. */
  public actionPotential(opts?: AnatomyOptions): this {
    drawActionPotential(this, opts);
    return this;
  }

  /** Draws a Renal Nephron & Countercurrent Loop. */
  public nephron(opts?: AnatomyOptions): this {
    drawNephron(this, opts);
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

  public sequenceDiagram(opts: SequenceDiagramOptions): this {
    drawSequenceDiagram(this, opts);
    return this;
  }

  public automaton(opts?: FsmOptions): this {
    drawAutomaton(this, opts);
    return this;
  }

  public neuralNet(opts?: NeuralNetOptions): this {
    drawNeuralNet(this, opts);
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

  public violinPlot(groups: ViolinGroup[], opts?: ViolinPlotOptions): this {
    drawViolinPlot(this, groups, opts);
    return this;
  }

  public rocCurve(series: RocCurveSeries[], opts?: RocCurveOptions): this {
    drawRocCurve(this, series, opts);
    return this;
  }

  public forestPlot(studies: ForestStudy[], opts?: ForestPlotOptions): this {
    drawForestPlot(this, studies, opts);
    return this;
  }

  public ridgePlot(series: RidgeSeries[], opts?: RidgePlotOptions): this {
    drawRidgePlot(this, series, opts);
    return this;
  }

  public radarChart(axesLabels: string[], series: RadarSeries[], opts?: RadarChartOptions): this {
    drawRadarChart(this, axesLabels, series, opts);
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

  /**
   * Asynchronously lays out any registered `elkjs` graphs (including `arch`, `logicCircuit`,
   * and `schematicFallback`) and returns the final SVG & figure HTML result.
   */
  public async render(): Promise<RenderResult> {
    await flushArchGraph(this);
    return this.toResult();
  }

  /**
   * Synchronously lays out any registered graphs using deterministic layered layout
   * and returns the final SVG & figure HTML result.
   */
  public renderSync(): RenderResult {
    flushArchGraphSync(this);
    return this.toResult();
  }
}
