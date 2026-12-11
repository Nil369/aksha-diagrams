import type {
  DslCommand,
  DslValue,
  ParsedAdScript,
  PointInput,
  RenderDocumentItem,
  RenderOptions,
  RenderResult,
} from '../types.js';
import { AkshaDiagram } from './canvas.js';
import {
  drawCustomSvg,
  drawEmbedPath,
  drawSchematicFallback,
} from './fallback.js';
import { parseFenceMeta } from './layout.js';
import { renderInlineRichTextHtml } from './mathjax.js';
import { parseAdDocument, parseAdScript } from './parser.js';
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
  type FeynmanPreset,
  type LogicGateType,
} from '../domains/physics.js';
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
} from '../domains/math.js';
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
  type DiatomicSpecies,
  type OrbitalType,
} from '../domains/chem.js';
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
  type AnatomyOptions,
  type PlantDiagramOptions,
} from '../domains/bio.js';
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
  type FsmStateSpec,
  type FsmTransitionSpec,
  type SequenceMessage,
} from '../domains/arch.js';
import {
  drawBarChart,
  drawBubblePlot,
  drawClusterMap,
  drawCompareCards,
  drawContourPlot,
  drawEcdfPlot,
  drawEventPlot,
  drawFillBetween,
  drawFlowSteps,
  drawForestPlot,
  drawGridFieldPlot,
  drawHeatmap,
  drawHexbinPlot,
  drawHistogram,
  drawJointPlot,
  drawLineChart,
  drawPairPlot,
  drawPerspective,
  drawPieChart,
  drawPlot3D,
  drawPointPlot,
  drawRadarChart,
  drawRidgePlot,
  drawRocCurve,
  drawStairsPlot,
  drawStemPlot,
  drawTextureSphere,
  drawTriPlot,
  drawViolinPlot,
  type BubblePoint,
  type ContourPlotOptions,
  type DataSeries,
  type ForestStudy,
  type GridFieldOptions,
  type HeatmapPalette,
  type HexbinPlotOptions,
  type PieSlice,
  type Plot3DOptions,
  type RocCurveSeries,
  type TriPlotOptions,
} from '../domains/data.js';
import {
  drawContourMap,
  drawEarthLayers,
  drawFault,
  drawGeoBlock,
  drawStrata,
  type LithologyType,
  type StrataLayer,
} from '../domains/geo.js';

function num(v: DslValue | undefined, fallback: number): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function optNum(v: DslValue | undefined): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function str(v: DslValue | undefined): string | undefined {
  if (v === undefined || v === null) return undefined;
  return String(v);
}

function bool(v: DslValue | undefined, fallback: boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (v === 'true') return true;
  if (v === 'false') return false;
  return fallback;
}

function point(v: DslValue | undefined, fallback: PointInput = [0, 0]): PointInput {
  if (Array.isArray(v) && v.length >= 2) {
    return [num(v[0], 0), num(v[1], 0)];
  }
  return fallback;
}

function pair(v: DslValue | undefined, fallback: [number, number]): [number, number] {
  if (Array.isArray(v) && v.length >= 2) {
    return [num(v[0], fallback[0]), num(v[1], fallback[1])];
  }
  return fallback;
}

function strArray(v: DslValue | undefined): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((item) => String(item));
}

function optStrArray(v: DslValue | undefined): string[] | undefined {
  if (Array.isArray(v)) return v.map((item) => String(item));
  if (typeof v === 'string' && v.trim()) {
    return v.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return undefined;
}

function parseBioOpts(k: Record<string, DslValue>): AnatomyOptions {
  return {
    cx: optNum(k.cx ?? k.x),
    cy: optNum(k.cy ?? k.y),
    scale: optNum(k.scale),
    showLabels: bool(k.labels ?? k.showLabels, true),
    labels: Array.isArray(k.labels) ? undefined : k.labels !== undefined ? bool(k.labels, true) : undefined,
    highlight: optStrArray(k.highlight),
    view: str(k.view) as AnatomyOptions['view'],
    chambers: k.chambers !== undefined ? bool(k.chambers, true) : undefined,
    title: str(k.title),
    detail: str(k.detail) as AnatomyOptions['detail'],
    labelMode: str(k.labelMode) as AnatomyOptions['labelMode'],
    terminology: str(k.terminology) as AnatomyOptions['terminology'],
    layers: optStrArray(k.layers),
    hideLayers: optStrArray(k.hideLayers),
    legend: k.legend !== undefined ? bool(k.legend, false) : undefined,
    attribution: k.attribution !== undefined ? bool(k.attribution, true) : undefined,
    interactive: k.interactive !== undefined ? bool(k.interactive, true) : undefined,
    zoomRegion: str(k.zoomRegion ?? k.zoom),
    trimWhitespace: k.trimWhitespace !== undefined ? bool(k.trimWhitespace, true) : undefined,
    style: str(k.style) as AnatomyOptions['style'],
    numberMarkers: k.numberMarkers !== undefined ? bool(k.numberMarkers, false) : undefined,
  };
}

function numArray(v: DslValue | undefined): number[] {
  if (!Array.isArray(v)) return [];
  return v.map((item) => num(item, 0));
}

function numMatrix(v: DslValue | undefined): number[][] {
  if (!Array.isArray(v)) return [];
  return v.map((row) => numArray(row));
}

function parseSeriesList(d: AkshaDiagram, raw: DslValue | undefined): DataSeries[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((entry) => Array.isArray(entry) && entry.length >= 2)
      .map((entry) => {
        const arr = entry as DslValue[];
        const name = String(arr[0]);
        const values = Array.isArray(arr[1]) ? numArray(arr[1]) : arr.slice(1).map((x) => num(x, 0));
        return { name, values };
      });
  }
  const queued = (d.state.dataSeries as DataSeries[] | undefined) ?? [];
  d.state.dataSeries = [];
  return queued;
}

function parseStrataLayers(d: AkshaDiagram, raw: DslValue | undefined): StrataLayer[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((entry) => Array.isArray(entry) && entry.length >= 1)
      .map((entry) => {
        const arr = entry as DslValue[];
        return {
          name: String(arr[0]),
          lithology: arr[1] ? (String(arr[1]) as LithologyType) : undefined,
          thickness: arr[2] !== undefined ? num(arr[2], 1) : 1,
          color: arr[3] ? String(arr[3]) : undefined,
        };
      });
  }
  const queued = (d.state.geoLayers as StrataLayer[] | undefined) ?? [];
  d.state.geoLayers = [];
  return queued;
}

function executeCommand(d: AkshaDiagram, cmd: DslCommand): void {
  const name = cmd.name.toLowerCase();
  const a = cmd.args;
  const k = cmd.kwargs;

  switch (name) {
    // ---- Core Primitives ----
    case 'group': {
      d.group(
        {
          id: str(k.id ?? a[0]),
          x: optNum(k.x),
          y: optNum(k.y),
          rotate: optNum(k.rotate),
          scale: optNum(k.scale),
          opacity: optNum(k.opacity),
          transform: str(k.transform),
          className: str(k.class ?? k.className),
        },
        () => {
          for (const child of cmd.children ?? []) {
            executeCommand(d, child);
          }
        }
      );
      break;
    }

    case 'rect': {
      d.rect(
        num(k.x ?? a[0], 0),
        num(k.y ?? a[1], 0),
        num(k.width ?? k.w ?? a[2], 80),
        num(k.height ?? k.h ?? a[3], 48),
        {
          fill: str(k.fill),
          stroke: str(k.stroke),
          strokeWidth: optNum(k.strokeWidth ?? k.sw),
          rx: optNum(k.rx),
          ry: optNum(k.ry),
          opacity: optNum(k.opacity),
          dash: str(k.dash),
          label: str(k.label ?? a[4]),
          fontSize: optNum(k.fontSize),
        }
      );
      break;
    }

    case 'circle': {
      d.circle(
        num(k.cx ?? k.x ?? a[0], 100),
        num(k.cy ?? k.y ?? a[1], 100),
        num(k.r ?? a[2], 30),
        {
          fill: str(k.fill),
          stroke: str(k.stroke),
          strokeWidth: optNum(k.strokeWidth ?? k.sw),
          opacity: optNum(k.opacity),
          dash: str(k.dash),
          label: str(k.label ?? a[3]),
          fontSize: optNum(k.fontSize),
        }
      );
      break;
    }

    case 'ellipse': {
      d.ellipse(
        num(k.cx ?? k.x ?? a[0], 100),
        num(k.cy ?? k.y ?? a[1], 100),
        num(k.rx ?? a[2], 45),
        num(k.ry ?? a[3], 25),
        {
          fill: str(k.fill),
          stroke: str(k.stroke),
          strokeWidth: optNum(k.strokeWidth),
          opacity: optNum(k.opacity),
          dash: str(k.dash),
          label: str(k.label ?? a[4]),
        }
      );
      break;
    }

    case 'line': {
      if (k.from || k.to || Array.isArray(a[0])) {
        const p1 = Array.isArray(point(k.from ?? a[0]))
          ? (point(k.from ?? a[0]) as [number, number])
          : [0, 0];
        const p2 = Array.isArray(point(k.to ?? a[1]))
          ? (point(k.to ?? a[1]) as [number, number])
          : [100, 100];
        d.line(p1[0], p1[1], p2[0], p2[1], {
          stroke: str(k.stroke ?? k.color),
          strokeWidth: optNum(k.strokeWidth ?? k.sw),
          dash: str(k.dash),
          opacity: optNum(k.opacity),
        });
      } else {
        d.line(num(k.x1 ?? a[0], 0), num(k.y1 ?? a[1], 0), num(k.x2 ?? a[2], 100), num(k.y2 ?? a[3], 100), {
          stroke: str(k.stroke ?? k.color),
          strokeWidth: optNum(k.strokeWidth ?? k.sw),
          dash: str(k.dash),
          opacity: optNum(k.opacity),
        });
      }
      break;
    }

    case 'arrow': {
      let p1: PointInput;
      let p2: PointInput;
      let labelFallback: string | undefined;
      if (k.from || k.to || Array.isArray(a[0])) {
        p1 = point(k.from ?? a[0], [0, 0]);
        p2 = point(k.to ?? a[1], [100, 100]);
        labelFallback = str(a[2]);
      } else {
        p1 = [num(k.x1 ?? a[0], 0), num(k.y1 ?? a[1], 0)];
        p2 = [num(k.x2 ?? a[2], 100), num(k.y2 ?? a[3], 100)];
        labelFallback = str(a[4]);
      }
      d.arrow(p1, p2, {
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth ?? k.sw),
        dash: str(k.dash),
        headSize: optNum(k.headSize),
        double: bool(k.double, false),
        label: str(k.label ?? labelFallback),
        labelOffset: optNum(k.labelOffset),
      });
      break;
    }

    case 'path': {
      d.path(str(k.d ?? a[0]) ?? '', {
        fill: str(k.fill),
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
        dash: str(k.dash),
        opacity: optNum(k.opacity),
      });
      break;
    }

    case 'text': {
      d.smartText(
        num(k.x ?? a[0], d.width / 2),
        num(k.y ?? a[1], d.height / 2),
        str(k.text ?? k.content ?? k.label ?? a[2]) ?? '',
        {
          fontSize: optNum(k.size ?? k.fontSize),
          anchor: str(k.anchor) as 'start' | 'middle' | 'end' | undefined,
          fill: str(k.color ?? k.fill),
          weight: str(k.weight),
          italic: bool(k.italic, false),
          mono: bool(k.mono, false),
          rotate: optNum(k.rotate),
        }
      );
      break;
    }

    case 'math': {
      d.math(
        num(k.x ?? a[0], d.width / 2),
        num(k.y ?? a[1], d.height / 2),
        str(k.tex ?? k.expr ?? a[2]) ?? '',
        {
          size: optNum(k.size ?? k.fontSize),
          scale: optNum(k.scale),
          color: str(k.color ?? k.fill),
          anchor: str(k.anchor) as 'start' | 'middle' | 'end' | undefined,
          display: bool(k.display, false),
        }
      );
      break;
    }

    // ---- Physics ----
    case 'wall': {
      drawWall(d, num(k.x ?? a[0], 40), num(k.y ?? a[1], 60), num(k.length ?? k.len ?? a[2], 160), {
        orientation: str(k.orientation ?? a[3]) as 'vertical' | 'horizontal' | undefined,
        hatchSide: str(k.hatchSide) as 'left' | 'right' | 'top' | 'bottom' | undefined,
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
      });
      break;
    }

    case 'spring': {
      const from = point(k.from ?? a[0], [40, 140]);
      const to = point(k.to ?? a[1], [220, 140]);
      const coils = num(k.coils ?? a[2], 8);
      drawSpring(d, from, to, coils, {
        amplitude: optNum(k.amplitude ?? k.amp),
        lead: optNum(k.lead),
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
        label: str(k.label ?? a[3]),
      });
      break;
    }

    case 'mass':
    case 'box': {
      drawMass(
        d,
        num(k.x ?? a[0], 200),
        num(k.y ?? a[1], 110),
        num(k.w ?? k.width ?? a[2], 64),
        num(k.h ?? k.height ?? a[3], 48),
        {
          label: str(k.label ?? a[4]),
          fill: str(k.fill),
          stroke: str(k.stroke ?? k.color),
          strokeWidth: optNum(k.strokeWidth),
          rotate: optNum(k.rotate),
          rx: optNum(k.rx),
        }
      );
      break;
    }

    case 'pulley': {
      drawPulley(
        d,
        num(k.cx ?? k.x ?? a[0], 300),
        num(k.cy ?? k.y ?? a[1], 100),
        num(k.r ?? k.radius ?? a[2], 24),
        {
          anchor: str(k.anchor) as 'top' | 'bottom' | 'left' | 'right' | 'none' | undefined,
          label: str(k.label ?? a[3]),
          stroke: str(k.stroke ?? k.color),
          fill: str(k.fill),
        }
      );
      break;
    }

    case 'incline': {
      drawIncline(d, num(k.angle ?? a[0], 30), {
        x: optNum(k.x ?? a[1]),
        y: optNum(k.y ?? a[2]),
        width: optNum(k.width ?? k.w ?? a[3]),
        label: str(k.label),
        showAngle: bool(k.showAngle, true),
        hatch: bool(k.hatch, true),
        fill: str(k.fill),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'vector': {
      const from = point(k.from ?? a[0], [100, 100]);
      const to = point(k.to ?? a[1], [200, 100]);
      drawVector(
        d,
        from,
        to,
        str(k.label ?? a[2]),
        str(k.color ?? k.stroke ?? a[3]),
        {
          strokeWidth: optNum(k.strokeWidth),
          headSize: optNum(k.headSize),
          labelOffset: optNum(k.labelOffset),
          dash: str(k.dash),
        }
      );
      break;
    }

    case 'resistor': {
      drawResistor(d, point(k.from ?? a[0], [60, 120]), point(k.to ?? a[1], [200, 120]), {
        peaks: optNum(k.peaks),
        amplitude: optNum(k.amplitude),
        label: str(k.label ?? k.value ?? a[2]),
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
      });
      break;
    }

    case 'capacitor': {
      drawCapacitor(d, point(k.from ?? a[0], [60, 120]), point(k.to ?? a[1], [200, 120]), {
        plateGap: optNum(k.plateGap ?? k.gap),
        plateLength: optNum(k.plateLength ?? k.length),
        label: str(k.label ?? k.value ?? a[2]),
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
      });
      break;
    }

    case 'lens': {
      drawLens(d, num(k.x ?? a[0], d.width / 2), num(k.y ?? a[1], d.height / 2), {
        type: (str(k.type ?? a[2]) as 'convex' | 'concave') ?? 'convex',
        height: optNum(k.height ?? k.h),
        width: optNum(k.width ?? k.w),
        focalLength: optNum(k.focalLength ?? k.f),
        opticalAxis: bool(k.opticalAxis ?? k.axis, true),
        label: str(k.label),
        stroke: str(k.stroke ?? k.color),
        fill: str(k.fill),
      });
      break;
    }

    case 'battery': {
      drawBattery(d, point(k.from ?? a[0], [80, 120]), point(k.to ?? a[1], [180, 120]), {
        cells: optNum(k.cells),
        voltage: str(k.voltage ?? k.value ?? a[2]),
        label: str(k.label),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'inductor': {
      drawInductor(d, point(k.from ?? a[0], [80, 120]), point(k.to ?? a[1], [220, 120]), {
        loops: optNum(k.loops),
        radius: optNum(k.radius ?? k.r),
        core: bool(k.core, false),
        label: str(k.label ?? k.value ?? a[2]),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'diode': {
      drawDiode(d, point(k.from ?? a[0], [100, 120]), point(k.to ?? a[1], [220, 120]), {
        type: str(k.type ?? a[2]) as 'pn' | 'zener' | 'led' | 'photodiode' | undefined,
        label: str(k.label ?? a[3]),
        stroke: str(k.stroke ?? k.color),
        fill: str(k.fill),
      });
      break;
    }

    case 'transistor': {
      drawTransistor(d, num(k.x ?? a[0], d.width / 2), num(k.y ?? a[1], d.height / 2), {
        type: str(k.type ?? a[2]) as 'npn' | 'pnp' | 'nmos' | 'pmos' | undefined,
        label: str(k.label ?? a[3]),
        stroke: str(k.stroke ?? k.color),
        showPins: bool(k.showPins, true),
      });
      break;
    }

    case 'logicgate': {
      const inputsVal = Array.isArray(k.inputs) ? k.inputs.map((x) => String(x)) : undefined;
      drawLogicGate(d, num(k.x ?? a[0], d.width / 2), num(k.y ?? a[1], d.height / 2), {
        type: str(k.type ?? a[2]) as LogicGateType | undefined,
        inputs: inputsVal,
        output: str(k.output ?? k.out),
        label: str(k.label),
        stroke: str(k.stroke ?? k.color),
        fill: str(k.fill),
      });
      break;
    }

    case 'pendulum': {
      drawPendulum(d, num(k.x ?? k.pivotX ?? a[0], d.width / 2), num(k.y ?? k.pivotY ?? a[1], 44), {
        length: optNum(k.length ?? k.len),
        angleDeg: optNum(k.angle ?? k.angleDeg ?? a[2]),
        bobRadius: optNum(k.bobRadius ?? k.r),
        label: str(k.label),
        showArc: bool(k.showArc, true),
        stroke: str(k.stroke ?? k.color),
        fill: str(k.fill),
      });
      break;
    }

    case 'feynman': {
      drawFeynman(d, {
        type: str(k.type ?? a[0]) as FeynmanPreset | undefined,
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'quantumwell': {
      drawQuantumWell(d, {
        type: str(k.type ?? a[0]) as 'infinite' | 'harmonic' | 'barrier' | undefined,
        levels: optNum(k.levels),
        probability: bool(k.probability ?? k.prob, false),
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'banddiagram': {
      drawBandDiagram(d, {
        type: str(k.type ?? a[0]) as BandDiagramOptions['type'],
        bias: str(k.bias ?? a[1]) as BandDiagramOptions['bias'],
        title: str(k.title),
      });
      break;
    }

    case 'spacetime': {
      drawSpacetime(d, {
        beta: optNum(k.beta ?? a[0]),
        title: str(k.title),
      });
      break;
    }

    case 'freebody': {
      drawFreeBody(d, {
        type: str(k.type ?? a[0]) as 'incline' | 'block' | 'hanging' | 'pulley' | undefined,
        angle: optNum(k.angle ?? a[1]),
        massLabel: str(k.massLabel ?? k.label),
        friction: k.friction !== undefined ? bool(k.friction, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'rayoptics': {
      drawRayOptics(d, {
        element: str(k.element ?? k.type ?? a[0]) as
          | 'convex-lens'
          | 'concave-lens'
          | 'concave-mirror'
          | 'convex-mirror'
          | 'prism'
          | undefined,
        focalLength: optNum(k.focalLength ?? k.f),
        objectDist: optNum(k.objectDist ?? k.do),
        objectHeight: optNum(k.objectHeight ?? k.ho),
        dispersion: k.dispersion !== undefined ? bool(k.dispersion, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'voltagesource': {
      drawVoltageSource(d, point(k.from ?? a[0], [80, 120]), point(k.to ?? a[1], [180, 120]), {
        type: str(k.type ?? a[2]) as 'ac' | 'dc' | undefined,
        label: str(k.label ?? k.voltage ?? a[3]),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'currentsource': {
      drawCurrentSource(d, point(k.from ?? a[0], [80, 120]), point(k.to ?? a[1], [180, 120]), {
        label: str(k.label ?? a[2]),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'ground': {
      drawGround(d, num(k.x ?? a[0], d.width / 2), num(k.y ?? a[1], 240), {
        label: str(k.label ?? a[2]),
        stroke: str(k.stroke ?? k.color),
      });
      break;
    }

    case 'waveform': {
      drawWaveform(d, {
        type: str(k.type ?? a[0]) as
          | 'sine'
          | 'cosine'
          | 'square'
          | 'triangle'
          | 'sawtooth'
          | 'damped'
          | 'standing'
          | 'superposition'
          | undefined,
        cycles: optNum(k.cycles),
        amplitude: optNum(k.amplitude ?? k.amp),
        phase: optNum(k.phase),
        damping: optNum(k.damping),
        showAnnotations: k.annotations !== undefined ? bool(k.annotations, true) : undefined,
        color: str(k.color ?? k.stroke),
        title: str(k.title),
      });
      break;
    }

    case 'fieldlines': {
      drawFieldLines(d, {
        type: str(k.type ?? a[0]) as
          | 'dipole-electric'
          | 'dipole-magnetic'
          | 'point-charge'
          | 'parallel-plates'
          | 'wire'
          | 'solenoid'
          | undefined,
        polarity: str(k.polarity) as '+' | '-' | undefined,
        density: optNum(k.density),
        title: str(k.title),
      });
      break;
    }

    case 'pnjunction': {
      drawPnJunction(d, {
        bias: str(k.bias ?? a[0]) as 'equilibrium' | 'forward' | 'reverse' | undefined,
        showCarriers: k.carriers !== undefined ? bool(k.carriers, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'bjt': {
      drawBjtCrossSection(d, {
        type: str(k.type ?? a[0]) as 'npn' | 'pnp' | undefined,
        mode: str(k.mode ?? a[1]) as 'active' | 'saturation' | 'cutoff' | undefined,
        title: str(k.title),
      });
      break;
    }

    case 'mosfet': {
      drawMosfet(d, {
        type: str(k.type ?? a[0]) as 'nmos' | 'pmos' | undefined,
        bias: str(k.bias ?? a[1]) as 'cutoff' | 'linear' | 'saturation' | undefined,
        showChannel: k.channel !== undefined ? bool(k.channel, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'cmosinverter': {
      drawCmosInverter(d, {
        view: str(k.view ?? a[0]) as 'cross-section' | 'both' | undefined,
        title: str(k.title),
      });
      break;
    }

    case 'logiccircuit': {
      drawLogicCircuit(d, {
        preset: str(k.preset ?? k.type ?? a[0]) as 'half-adder' | 'sr-latch' | 'mux2' | undefined,
        title: str(k.title),
      });
      break;
    }

    // ---- Mathematics ----
    case 'axes': {
      drawAxes(d, {
        x: k.x ? pair(k.x, [-5, 5]) : Array.isArray(a[0]) ? pair(a[0], [-5, 5]) : undefined,
        y: k.y ? pair(k.y, [-4, 4]) : Array.isArray(a[1]) ? pair(a[1], [-4, 4]) : undefined,
        grid: bool(k.grid, true),
        ticks: optNum(k.ticks),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'plot': {
      drawPlot(d, str(k.fn ?? k.expr ?? a[0]) ?? 'x', {
        label: str(k.label ?? a[1]),
        color: str(k.color ?? k.stroke ?? a[2]),
        from: optNum(k.from),
        to: optNum(k.to),
        samples: optNum(k.samples),
        strokeWidth: optNum(k.strokeWidth),
        dash: str(k.dash),
      });
      break;
    }

    case 'area': {
      drawArea(
        d,
        str(k.fn ?? a[0]) ?? 'x',
        optNum(k.from ?? a[1]),
        optNum(k.to ?? a[2]),
        {
          color: str(k.color ?? k.fill ?? a[3]),
          opacity: optNum(k.opacity),
          fn2: str(k.fn2),
          label: str(k.label),
        }
      );
      break;
    }

    case 'tangent': {
      drawTangent(d, str(k.fn ?? a[0]) ?? 'x^2', num(k.at ?? k.x ?? a[1], 1), {
        length: optNum(k.length ?? k.len),
        color: str(k.color ?? a[2]),
        label: str(k.label),
        showPoint: bool(k.showPoint, true),
        dash: str(k.dash),
      });
      break;
    }

    case 'triangle': {
      const labelsVal = Array.isArray(k.labels) ? k.labels.map((x) => String(x)) : undefined;
      drawTriangle(d, point(k.A ?? k.a ?? a[0], [0, 0]), point(k.B ?? k.b ?? a[1], [4, 0]), point(k.C ?? k.c ?? a[2], [1, 3]), {
        angles: bool(k.angles, true),
        labels: labelsVal,
        fill: str(k.fill),
        stroke: str(k.stroke ?? k.color),
        coords: str(k.coords) as 'math' | 'canvas' | undefined,
      });
      break;
    }

    case 'anglearc': {
      drawAngleArc(
        d,
        point(k.vertex ?? k.v ?? a[0], [100, 200]),
        point(k.p1 ?? a[1], [200, 200]),
        point(k.p2 ?? a[2], [150, 120]),
        {
          radius: optNum(k.radius ?? k.r),
          label: str(k.label ?? a[3]),
          rightAngle: bool(k.rightAngle, false),
          color: str(k.color ?? k.stroke),
          coords: str(k.coords) as 'math' | 'canvas' | undefined,
        }
      );
      break;
    }

    case 'venn': {
      drawVenn(d, {
        sets: optNum(k.sets ?? a[0]),
        labels: Array.isArray(k.labels) ? k.labels.map(String) : undefined,
        items: Array.isArray(k.items) ? k.items.map(String) : undefined,
        intersection: str(k.intersection),
        universal: str(k.universal),
        colors: Array.isArray(k.colors) ? k.colors.map(String) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'numberline': {
      const closedRaw = k.closed ?? k.closedPoints;
      const openRaw = k.open ?? k.openPoints;
      drawNumberLine(d, {
        min: optNum(k.min ?? a[0]),
        max: optNum(k.max ?? a[1]),
        step: optNum(k.step),
        closedPoints: Array.isArray(closedRaw) ? closedRaw.map((v) => num(v, 0)) : undefined,
        openPoints: Array.isArray(openRaw) ? openRaw.map((v) => num(v, 0)) : undefined,
        highlight: Array.isArray(k.highlight) ? k.highlight.map((v) => num(v, 0)) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'conic': {
      drawConic(d, {
        type: str(k.type ?? a[0]) as 'ellipse' | 'parabola' | 'hyperbola' | undefined,
        a: optNum(k.a),
        b: optNum(k.b),
        showFoci: bool(k.showFoci, true),
        showDirectrix: bool(k.showDirectrix, true),
        showAsymptotes: bool(k.showAsymptotes, true),
        title: str(k.title),
      });
      break;
    }

    case 'vectorfield': {
      drawVectorField(d, str(k.p ?? k.P ?? a[0]), str(k.q ?? k.Q ?? a[1]), {
        x: k.x ? pair(k.x, [-3, 3]) : undefined,
        y: k.y ? pair(k.y, [-3, 3]) : undefined,
        density: optNum(k.density),
        streamlines: bool(k.streamlines, true),
        title: str(k.title),
      });
      break;
    }

    case 'surface3d': {
      drawSurface3D(d, str(k.fn ?? k.expr ?? a[0]), {
        x: k.x ? pair(k.x, [-5, 5]) : undefined,
        y: k.y ? pair(k.y, [-5, 5]) : undefined,
        grid: optNum(k.grid),
        title: str(k.title),
      });
      break;
    }

    case 'complexplane': {
      drawComplexPlane(d, {
        roots: optNum(k.roots ?? a[0]),
        contourRadius: optNum(k.contourRadius ?? k.radius),
        title: str(k.title),
      });
      break;
    }

    case 'distribution': {
      drawDistribution(d, {
        type: str(k.type ?? a[0]) as 'normal' | 'student-t' | 'chi2' | undefined,
        mu: optNum(k.mu),
        sigma: optNum(k.sigma),
        df: optNum(k.df),
        shadeFrom: optNum(k.shadeFrom ?? k.from),
        shadeTo: optNum(k.shadeTo ?? k.to),
        title: str(k.title),
      });
      break;
    }

    case 'commdiagram': {
      drawCommDiagram(d, {
        objects: k.objects ? strArray(k.objects) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'unitcircle': {
      drawUnitCircle(d, {
        angleDeg: optNum(k.angle ?? k.angleDeg ?? a[0]),
        angleRad: optNum(k.angleRad),
        showSpecialAngles: k.specialAngles !== undefined ? bool(k.specialAngles, true) : undefined,
        showSinCos: k.sinCos !== undefined ? bool(k.sinCos, true) : undefined,
        showTan: k.tan !== undefined ? bool(k.tan, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'riemannsum': {
      drawRiemannSum(
        d,
        str(k.fn ?? a[0]) ?? '0.25*x^2 + 0.5',
        optNum(k.from ?? a[1]),
        optNum(k.to ?? a[2]),
        {
          n: optNum(k.n ?? a[3]),
          method: str(k.method) as 'left' | 'right' | 'midpoint' | 'trapezoid' | undefined,
          x: k.x ? pair(k.x, [-1, 5]) : undefined,
          y: k.y ? pair(k.y, [-0.5, 5]) : undefined,
          color: str(k.color),
          showCurve: k.curve !== undefined ? bool(k.curve, true) : undefined,
          title: str(k.title),
        }
      );
      break;
    }

    case 'circlegeometry': {
      drawCircleGeometry(d, {
        type: str(k.type ?? a[0]) as 'inscribed-angle' | 'tangent-radius' | 'chord-bisector' | 'secant-tangent' | undefined,
        radius: optNum(k.radius ?? k.r),
        title: str(k.title),
      });
      break;
    }

    case 'axes3d': {
      drawAxes3D(d, {
        extent: optNum(k.extent ?? a[0]),
        grid: k.grid !== undefined ? bool(k.grid, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    // ---- Chemistry ----
    case 'molecule': {
      drawMolecule(
        d,
        str(k.smiles ?? a[0]) ?? 'CCO',
        num(k.x ?? a[1], d.width / 2),
        num(k.y ?? a[2], d.height / 2),
        num(k.scale ?? a[3], 1),
        str(k.label ?? a[4]),
        {
          width: optNum(k.width ?? k.w),
          height: optNum(k.height ?? k.h),
          atomColors: k.atomColors !== undefined ? bool(k.atomColors, true) : undefined,
        }
      );
      break;
    }

    case 'reactionarrow': {
      drawReactionArrow(d, point(k.from ?? a[0], [180, 150]), point(k.to ?? a[1], [320, 150]), {
        top: str(k.top ?? a[2]),
        bottom: str(k.bottom ?? a[3]),
        reversible: bool(k.reversible ?? a[4], false),
        color: str(k.color ?? k.stroke),
        headSize: optNum(k.headSize),
      });
      break;
    }

    case 'electronarrow': {
      drawElectronArrow(d, point(k.from ?? a[0], [150, 120]), point(k.to ?? a[1], [240, 120]), {
        bend: optNum(k.bend ?? a[2]),
        doubleHead: bool(k.doubleHead, true),
        color: str(k.color ?? k.stroke),
      });
      break;
    }

    case 'orbital': {
      drawOrbital(d, num(k.x ?? a[0], d.width / 2), num(k.y ?? a[1], d.height / 2), {
        type: str(k.type ?? a[2]) as OrbitalType | undefined,
        scale: optNum(k.scale),
        label: str(k.label),
        positiveColor: str(k.positiveColor),
        negativeColor: str(k.negativeColor),
      });
      break;
    }

    case 'energydiagram': {
      drawEnergyDiagram(d, {
        type: str(k.type ?? a[0]) as 'exothermic' | 'endothermic' | undefined,
        catalyst: bool(k.catalyst, false),
        reactantsLabel: str(k.reactantsLabel ?? k.reactants),
        productsLabel: str(k.productsLabel ?? k.products),
        eaLabel: str(k.eaLabel ?? k.ea),
        dhLabel: str(k.dhLabel ?? k.dh),
        title: str(k.title),
      });
      break;
    }

    case 'titrationcurve': {
      drawTitrationCurve(d, {
        eqVolume: optNum(k.eqVolume ?? k.eq ?? a[0]),
        eqPh: optNum(k.eqPh ?? a[1]),
        initialPh: optNum(k.initialPh),
        finalPh: optNum(k.finalPh),
        maxVolume: optNum(k.maxVolume),
        title: str(k.title),
      });
      break;
    }

    case 'modiagram': {
      drawMoDiagram(d, {
        molecule: str(k.molecule ?? k.species ?? a[0]) as DiatomicSpecies | undefined,
        title: str(k.title),
      });
      break;
    }

    case 'jablonski': {
      drawJablonski(d, { title: str(k.title ?? a[0]) });
      break;
    }

    case 'phasediagram': {
      drawPhaseDiagram(d, {
        substance: str(k.substance ?? a[0]) as 'CO2' | 'H2O' | undefined,
        title: str(k.title),
      });
      break;
    }

    case 'crystallattice': {
      drawCrystalLattice(d, {
        type: str(k.type ?? a[0]) as 'sc' | 'bcc' | 'fcc' | undefined,
        title: str(k.title),
      });
      break;
    }

    case 'bohr': {
      drawBohrModel(d, {
        element: str(k.element ?? a[0]),
        atomicNumber: optNum(k.z ?? k.atomicNumber),
        shells: k.shells ? numArray(k.shells) : undefined,
        charge: optNum(k.charge),
        showShellLabels: k.labels !== undefined ? bool(k.labels, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'hybridization': {
      drawHybridization(d, {
        type: str(k.type ?? a[0]) as 'sp' | 'sp2' | 'sp3' | undefined,
        showEnergy: k.energy !== undefined ? bool(k.energy, true) : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'galvaniccell': {
      drawGalvanicCell(d, {
        anode: str(k.anode ?? a[0]),
        cathode: str(k.cathode ?? a[1]),
        voltage: str(k.voltage ?? a[2]),
        type: str(k.type) as 'galvanic' | 'electrolytic' | undefined,
        saltBridge: str(k.saltBridge),
        title: str(k.title),
      });
      break;
    }

    case 'glassware': {
      drawGlassware(d, {
        type: str(k.type ?? a[0]) as 'titration' | 'distillation' | 'beaker' | 'erlenmeyer' | 'round-bottom' | undefined,
        liquidColor: str(k.color ?? k.liquidColor),
        title: str(k.title),
      });
      break;
    }

    // ---- Biology ----
    case 'bilayer': {
      drawBilayer(d, point(k.from ?? a[0], [40, 160]), point(k.to ?? a[1], [560, 160]), {
        spacing: optNum(k.spacing),
        headRadius: optNum(k.headRadius),
        tailLength: optNum(k.tailLength),
        wave: optNum(k.wave),
        headColor: str(k.headColor ?? k.color),
        tailColor: str(k.tailColor),
        proteins: bool(k.proteins, false),
      });
      break;
    }

    case 'dna': {
      drawDna(
        d,
        num(k.x ?? a[0], 60),
        num(k.y ?? a[1], d.height / 2),
        num(k.length ?? k.len ?? a[2], 420),
        num(k.turns ?? a[3], 3),
        {
          amplitude: optNum(k.amplitude ?? k.amp),
          orientation: str(k.orientation) as 'horizontal' | 'vertical' | undefined,
          basePairs: bool(k.basePairs, true),
          colorA: str(k.colorA),
          colorB: str(k.colorB),
        }
      );
      break;
    }

    case 'pathwaynode': {
      drawPathwayNode(
        d,
        str(k.id ?? a[0]) ?? `n${Math.random()}`,
        str(k.label ?? a[1] ?? k.id ?? a[0]) ?? '',
        {
          shape: str(k.shape ?? a[2]) as 'enzyme' | 'receptor' | 'metabolite' | undefined,
          x: optNum(k.x ?? a[3]),
          y: optNum(k.y ?? a[4]),
          width: optNum(k.width ?? k.w),
          height: optNum(k.height ?? k.h),
          color: str(k.color),
          fill: str(k.fill),
        }
      );
      break;
    }

    case 'pathwayedge': {
      const fromVal = Array.isArray(k.from ?? a[0])
        ? point(k.from ?? a[0])
        : (str(k.from ?? a[0]) ?? '');
      const toVal = Array.isArray(k.to ?? a[1])
        ? point(k.to ?? a[1])
        : (str(k.to ?? a[1]) ?? '');
      drawPathwayEdge(d, fromVal, toVal, {
        type: str(k.type ?? a[2]) as 'activate' | 'inhibit' | undefined,
        label: str(k.label ?? a[3]),
        color: str(k.color),
        bend: optNum(k.bend),
      });
      break;
    }

    case 'anatomy': {
      const base = parseBioOpts(k);
      drawAnatomy(d, str(k.system ?? k.type ?? a[0]) ?? 'heart', {
        ...base,
        cx: optNum(k.cx ?? k.x) ?? base.cx,
        cy: optNum(k.cy ?? k.y) ?? base.cy,
      });
      break;
    }

    case 'anatomogram': {
      const base = parseBioOpts(k);
      drawAnatomogram(d, (str(k.organ ?? k.type ?? a[0]) ?? 'kidney') as AnatomogramOrgan, base);
      break;
    }

    case 'heart': {
      const base = parseBioOpts(k);
      drawHumanHeart(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'respiratory': {
      const base = parseBioOpts(k);
      drawRespiratorySystem(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'digestive': {
      const base = parseBioOpts(k);
      drawDigestiveSystem(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'brain': {
      const base = parseBioOpts(k);
      drawHumanBrain(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'reproductive': {
      const base = parseBioOpts(k);
      drawReproductiveSystem(d, {
        ...base,
        type: str(k.type ?? a[0]) as 'female' | 'male' | undefined,
      });
      break;
    }

    case 'skeletal': {
      const base = parseBioOpts(k);
      drawSkeletalSystem(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'muscular': {
      const base = parseBioOpts(k);
      drawMuscularSystem(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'lymphatic': {
      const base = parseBioOpts(k);
      drawLymphaticSystem(d, {
        ...base,
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
      });
      break;
    }

    case 'urinary': {
      const base = parseBioOpts(k);
      drawAnatomy(d, str(k.organ ?? k.type ?? a[0]) ?? 'human-urinary-system', base);
      break;
    }

    case 'endocrine': {
      const base = parseBioOpts(k);
      drawAnatomy(d, str(k.gland ?? k.type ?? a[0]) ?? 'human-endocrine-system', base);
      break;
    }

    case 'integumentary': {
      const base = parseBioOpts(k);
      drawAnatomy(d, str(k.type ?? a[0]) ?? 'human-skin', base);
      break;
    }

    case 'sensory': {
      const base = parseBioOpts(k);
      drawAnatomy(d, str(k.organ ?? k.type ?? a[0]) ?? 'human-eye', base);
      break;
    }

    case 'plant': {
      const base = parseBioOpts(k);
      drawPlantDiagram(d, {
        ...base,
        type: str(k.type ?? a[0]) as PlantDiagramOptions['type'],
      });
      break;
    }

    case 'neuron': {
      const base = parseBioOpts(k);
      drawNeuron(d, {
        ...base,
        showSynapseInset: bool(k.synapse ?? k.showSynapseInset, true),
      });
      break;
    }

    case 'sarcomere': {
      drawSarcomere(d, parseBioOpts(k));
      break;
    }

    case 'actionpotential': {
      drawActionPotential(d, {
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'nephron': {
      drawNephron(d, parseBioOpts(k));
      break;
    }

    // ---- Software Engineering / Architecture ----
    case 'node': {
      registerArchNode(
        d,
        str(k.id ?? a[0]) ?? 'node',
        str(k.label ?? a[1] ?? k.id ?? a[0]) ?? 'Node',
        {
          type: str(k.type ?? a[2]) as ArchNodeType | undefined,
          sublabel: str(k.sublabel),
          color: str(k.color),
          x: optNum(k.x),
          y: optNum(k.y),
          width: optNum(k.width ?? k.w),
          height: optNum(k.height ?? k.h),
        }
      );
      break;
    }

    case 'edge': {
      registerArchEdge(
        d,
        str(k.from ?? a[0]) ?? '',
        str(k.to ?? a[1]) ?? '',
        {
          weight: optNum(k.weight ?? a[2]),
          label: str(k.label ?? a[3]),
          style: str(k.style ?? a[4]) as 'solid' | 'dashed' | undefined,
          bidirectional: bool(k.bidirectional, false),
          color: str(k.color),
        }
      );
      break;
    }

    case 'seqmsg': {
      const list = (d.state.seqMsgs as SequenceMessage[] | undefined) ?? [];
      list.push({
        from: str(k.from ?? a[0]) ?? '',
        to: str(k.to ?? a[1]) ?? '',
        label: str(k.label ?? a[2]) ?? '',
        style: str(k.style ?? a[3]) as 'solid' | 'dashed' | undefined,
        color: str(k.color),
      });
      d.state.seqMsgs = list;
      break;
    }

    case 'sequencediagram': {
      const participants = strArray(k.participants ?? a[0]);
      const msgs = (d.state.seqMsgs as SequenceMessage[] | undefined) ?? [];
      d.state.seqMsgs = [];
      drawSequenceDiagram(d, {
        participants,
        messages: msgs,
        title: str(k.title),
      });
      break;
    }

    case 'fsmstate': {
      const list = (d.state.fsmStates as FsmStateSpec[] | undefined) ?? [];
      list.push({
        id: str(k.id ?? a[0]) ?? `q${list.length}`,
        label: str(k.label ?? a[1]),
        initial: bool(k.initial, false),
        accepting: bool(k.accepting, false),
      });
      d.state.fsmStates = list;
      break;
    }

    case 'fsmedge': {
      const list = (d.state.fsmEdges as FsmTransitionSpec[] | undefined) ?? [];
      list.push({
        from: str(k.from ?? a[0]) ?? '',
        to: str(k.to ?? a[1]) ?? '',
        label: str(k.label ?? a[2]) ?? '',
        bend: optNum(k.bend),
      });
      d.state.fsmEdges = list;
      break;
    }

    case 'automaton':
    case 'fsm': {
      const states = (d.state.fsmStates as FsmStateSpec[] | undefined) ?? undefined;
      const transitions = (d.state.fsmEdges as FsmTransitionSpec[] | undefined) ?? undefined;
      d.state.fsmStates = [];
      d.state.fsmEdges = [];
      drawAutomaton(d, {
        states: states && states.length > 0 ? states : undefined,
        transitions: transitions && transitions.length > 0 ? transitions : undefined,
        title: str(k.title),
      });
      break;
    }

    case 'neuralnet': {
      drawNeuralNet(d, {
        type: str(k.type ?? a[0]) as 'mlp' | 'transformer' | undefined,
        layers: k.layers ? numArray(k.layers) : undefined,
        labels: k.labels ? strArray(k.labels) : undefined,
        title: str(k.title),
      });
      break;
    }

    // ---- Data Visualization & Explanatory Diagrams ----
    case 'series': {
      const list = (d.state.dataSeries as DataSeries[] | undefined) ?? [];
      list.push({
        name: str(k.name ?? a[0]) ?? `Series ${list.length + 1}`,
        values: numArray(k.values ?? a[1]),
        color: str(k.color ?? a[2]),
        errors: k.errors ? numArray(k.errors) : undefined,
      });
      d.state.dataSeries = list;
      break;
    }

    case 'barchart': {
      const cats = strArray(k.categories ?? k.x ?? a[0]);
      const series = parseSeriesList(d, k.series ?? a[1]);
      drawBarChart(d, cats, series, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        yLabel: str(k.yLabel),
        stacked: bool(k.stacked, false),
        showValues: bool(k.values ?? k.showValues, false),
        colors: k.colors ? strArray(k.colors) : undefined,
        showLegend: bool(k.legend ?? k.showLegend, true),
      });
      break;
    }

    case 'linechart':
    case 'stackedarea': {
      const xVals = Array.isArray(k.x ?? a[0]) ? ((k.x ?? a[0]) as Array<string | number>) : [];
      const series = parseSeriesList(d, k.series ?? a[1]);
      const isStacked = name === 'stackedarea' || bool(k.stacked, false);
      drawLineChart(d, xVals, series, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        area: bool(k.area, isStacked),
        stacked: isStacked,
        smooth: bool(k.smooth, false),
        colors: k.colors ? strArray(k.colors) : undefined,
        showPoints: bool(k.points ?? k.showPoints, true),
        showLegend: bool(k.legend ?? k.showLegend, true),
      });
      break;
    }

    case 'histogram': {
      drawHistogram(d, numArray(k.counts ?? k.values ?? a[0]), {
        title: str(k.title ?? a[1]),
        subtitle: str(k.subtitle),
        color: str(k.color),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        binLabels: k.labels ? strArray(k.labels) : undefined,
        kde: bool(k.kde, false),
      });
      break;
    }

    case 'heatmap': {
      drawHeatmap(d, numMatrix(k.matrix ?? k.data ?? a[0]), {
        rowLabels: k.rows ? strArray(k.rows) : k.rowLabels ? strArray(k.rowLabels) : undefined,
        colLabels: k.cols ? strArray(k.cols) : k.colLabels ? strArray(k.colLabels) : undefined,
        title: str(k.title),
        subtitle: str(k.subtitle),
        palette: (str(k.palette) as HeatmapPalette) ?? 'diverging',
        showValues: bool(k.values ?? k.showValues, true),
        min: optNum(k.min),
        max: optNum(k.max),
        scaleLabel: str(k.scaleLabel ?? k.label),
      });
      break;
    }

    case 'flowsteps': {
      const rawSteps = k.steps ?? a[0];
      const steps = Array.isArray(rawSteps) ? rawSteps.map((s) => String(s)) : a.map((s) => String(s));
      drawFlowSteps(d, steps, {
        direction: str(k.direction) as 'horizontal' | 'vertical' | undefined,
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'comparecards': {
      drawCompareCards(
        d,
        {
          title: str(k.leftTitle ?? a[0]) ?? 'Option A',
          subtitle: str(k.leftSub ?? k.leftSubtitle),
          bullets: k.leftBullets ? strArray(k.leftBullets) : undefined,
          color: str(k.leftColor),
        },
        {
          title: str(k.rightTitle ?? a[1]) ?? 'Option B',
          subtitle: str(k.rightSub ?? k.rightSubtitle),
          bullets: k.rightBullets ? strArray(k.rightBullets) : undefined,
          color: str(k.rightColor),
        }
      );
      break;
    }

    case 'perspective': {
      drawPerspective(d, {
        horizonY: optNum(k.horizonY ?? a[0]),
        vpX: optNum(k.vpX ?? a[1]),
        count: optNum(k.count ?? a[2]),
        color: str(k.color),
        label: str(k.label),
      });
      break;
    }

    case 'texturesphere': {
      drawTextureSphere(d, optNum(k.cx ?? a[0]), optNum(k.cy ?? a[1]), optNum(k.r ?? a[2]), {
        fill: str(k.fill),
        gridColor: str(k.gridColor),
        label: str(k.label),
        showSourceGrid: bool(k.showSourceGrid, true),
      });
      break;
    }

    case 'slice': {
      const list = (d.state.pieSlices as PieSlice[] | undefined) ?? [];
      list.push({
        label: str(k.label ?? k.name ?? a[0]) ?? `Slice ${list.length + 1}`,
        value: num(k.value ?? a[1], 1),
        color: str(k.color ?? a[2]),
      });
      d.state.pieSlices = list;
      break;
    }

    case 'piechart':
    case 'donutchart': {
      const rawSlices = k.slices ?? a[0];
      let slices: PieSlice[] = [];
      if (Array.isArray(rawSlices)) {
        slices = rawSlices
          .filter((item) => Array.isArray(item) && item.length >= 2)
          .map((item) => {
            const arr = item as DslValue[];
            return {
              label: String(arr[0]),
              value: num(arr[1], 0),
              color: arr[2] ? String(arr[2]) : undefined,
            };
          });
      } else {
        slices = (d.state.pieSlices as PieSlice[] | undefined) ?? [];
        d.state.pieSlices = [];
      }
      drawPieChart(d, slices, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        centerLabel: str(k.centerLabel),
        donut: name === 'donutchart' || bool(k.donut, false),
        showPercentages: bool(k.percentages ?? k.showPercentages, true),
        showLegend: bool(k.legend ?? k.showLegend, true),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'bubble': {
      const list = (d.state.bubblePoints as BubblePoint[] | undefined) ?? [];
      list.push({
        x: num(k.x ?? a[0], 0),
        y: num(k.y ?? a[1], 0),
        size: num(k.size ?? k.r ?? a[2], 12),
        label: str(k.label ?? a[3]),
        color: str(k.color ?? a[4]),
      });
      d.state.bubblePoints = list;
      break;
    }

    case 'bubbleplot':
    case 'scatterplot': {
      const rawPts = k.points ?? a[0];
      let points: BubblePoint[] = [];
      if (Array.isArray(rawPts)) {
        points = rawPts
          .filter((item) => Array.isArray(item) && item.length >= 2)
          .map((item) => {
            const arr = item as DslValue[];
            return {
              x: num(arr[0], 0),
              y: num(arr[1], 0),
              size: arr[2] !== undefined ? num(arr[2], 10) : 10,
              label: arr[3] ? String(arr[3]) : undefined,
              color: arr[4] ? String(arr[4]) : undefined,
            };
          });
      } else {
        points = (d.state.bubblePoints as BubblePoint[] | undefined) ?? [];
        d.state.bubblePoints = [];
      }
      drawBubblePlot(d, points, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        minRadius: optNum(k.minRadius),
        maxRadius: optNum(k.maxRadius),
        regression: bool(k.regression, false),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'violinplot':
    case 'boxplot': {
      const groups = parseSeriesList(d, k.groups ?? a[0]);
      drawViolinPlot(d, groups, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        yLabel: str(k.yLabel),
        showBox: bool(k.box ?? k.showBox, true),
        showPoints: bool(k.points ?? k.showPoints, true),
        halfViolin: bool(k.half ?? k.halfViolin, false),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'rocseries': {
      const list = (d.state.rocSeries as RocCurveSeries[] | undefined) ?? [];
      const rawPts = k.points ?? a[1];
      const pts: Array<[number, number]> = Array.isArray(rawPts)
        ? rawPts
            .filter((p) => Array.isArray(p) && p.length >= 2)
            .map((p) => [num((p as DslValue[])[0], 0), num((p as DslValue[])[1], 0)])
        : [];
      list.push({ name: str(k.name ?? a[0]) ?? `Model ${list.length + 1}`, points: pts, color: str(k.color ?? a[2]) });
      d.state.rocSeries = list;
      break;
    }

    case 'roccurve': {
      const list = (d.state.rocSeries as RocCurveSeries[] | undefined) ?? [];
      d.state.rocSeries = [];
      drawRocCurve(d, list, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        showDiagonal: bool(k.diagonal ?? k.showDiagonal, true),
        fillAuc: bool(k.fillAuc, true),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'study': {
      const list = (d.state.forestStudies as ForestStudy[] | undefined) ?? [];
      list.push({
        name: str(k.name ?? a[0]) ?? `Study ${list.length + 1}`,
        estimate: num(k.estimate ?? a[1], 1),
        low: num(k.low ?? a[2], 0.8),
        high: num(k.high ?? a[3], 1.2),
        weight: optNum(k.weight ?? a[4]),
      });
      d.state.forestStudies = list;
      break;
    }

    case 'forestplot': {
      const studies = (d.state.forestStudies as ForestStudy[] | undefined) ?? [];
      d.state.forestStudies = [];
      const sumArr = Array.isArray(k.summary) ? k.summary.map((v) => num(v, 1)) : undefined;
      drawForestPlot(d, studies, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        nullValue: optNum(k.nullValue),
        summaryEstimate: sumArr && sumArr.length >= 3 ? [sumArr[0], sumArr[1], sumArr[2]] : undefined,
        color: str(k.color),
      });
      break;
    }

    case 'ridgeplot': {
      const series = parseSeriesList(d, k.series ?? a[0]);
      drawRidgePlot(d, series, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        overlap: optNum(k.overlap),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'radarchart': {
      const axes = strArray(k.axes ?? a[0]);
      const series = parseSeriesList(d, k.series ?? a[1]);
      drawRadarChart(d, axes, series, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        maxVal: optNum(k.max ?? k.maxVal),
        levels: optNum(k.levels),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'stemplot': {
      drawStemPlot(d, numArray(k.x ?? a[0]), numArray(k.y ?? a[1]), {
        baseline: optNum(k.baseline),
        color: str(k.color),
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'stairsplot': {
      drawStairsPlot(d, numArray(k.values ?? a[0]), k.edges ? numArray(k.edges) : undefined, {
        fillArea: bool(k.fill ?? k.fillArea, true),
        color: str(k.color),
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'fillbetween': {
      drawFillBetween(
        d,
        numArray(k.x ?? a[0]),
        numArray(k.y1 ?? k.yLow ?? a[1]),
        numArray(k.y2 ?? k.yHigh ?? a[2]),
        k.mean ? numArray(k.mean) : undefined,
        {
          color: str(k.color),
          bandLabel: str(k.bandLabel ?? k.label),
          title: str(k.title),
          subtitle: str(k.subtitle),
          xLabel: str(k.xLabel),
          yLabel: str(k.yLabel),
        }
      );
      break;
    }

    case 'pointplot':
    case 'errorbar': {
      const cats = strArray(k.x ?? k.categories ?? a[0]);
      const series = parseSeriesList(d, k.series ?? a[1]);
      drawPointPlot(d, cats, series, {
        joinLines: bool(k.join ?? k.joinLines, true),
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'ecdfplot':
    case 'ecdf': {
      const groups = parseSeriesList(d, k.series ?? a[0]);
      drawEcdfPlot(d, groups, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'eventplot': {
      const tracks = parseSeriesList(d, k.tracks ?? k.series ?? a[0]);
      drawEventPlot(d, tracks, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'hexbinplot':
    case 'hexbin':
    case 'hist2d':
    case 'hist2dplot': {
      const rawPts = k.points ?? a[0];
      const pts: Array<[number, number]> = Array.isArray(rawPts)
        ? rawPts
            .filter((p) => Array.isArray(p) && p.length >= 2)
            .map((p) => [num((p as DslValue[])[0], 0), num((p as DslValue[])[1], 0)])
        : [];
      const fallbackMode: HexbinPlotOptions['mode'] =
        name === 'hist2d' || name === 'hist2dplot' ? 'hist2d' : 'hexbin';
      drawHexbinPlot(d, pts, {
        mode: (str(k.mode) as HexbinPlotOptions['mode']) ?? fallbackMode,
        bins: optNum(k.bins),
        palette: (str(k.palette) as HeatmapPalette) ?? 'viridis',
        scaleLabel: str(k.scaleLabel),
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'jointplot': {
      const rawPts = k.points ?? a[0];
      const pts: Array<[number, number]> = Array.isArray(rawPts)
        ? rawPts
            .filter((p) => Array.isArray(p) && p.length >= 2)
            .map((p) => [num((p as DslValue[])[0], 0), num((p as DslValue[])[1], 0)])
        : [];
      drawJointPlot(d, pts, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    case 'contourplot':
    case 'contourf':
    case 'pcolormesh': {
      const mat = numMatrix(k.matrix ?? k.z ?? a[0]);
      const defaultMode: ContourPlotOptions['mode'] =
        name === 'pcolormesh' ? 'pcolormesh' : 'contourf';
      drawContourPlot(d, mat, {
        mode: (str(k.mode) as ContourPlotOptions['mode']) ?? defaultMode,
        palette: (str(k.palette) as HeatmapPalette) ?? 'viridis',
        scaleLabel: str(k.scaleLabel),
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'gridfield':
    case 'quiverplot':
    case 'streamplot':
    case 'barbsplot': {
      const defaultFieldMode: GridFieldOptions['mode'] =
        name === 'streamplot' ? 'stream' : name === 'barbsplot' ? 'barbs' : 'quiver';
      drawGridFieldPlot(d, {
        mode: (str(k.mode) as GridFieldOptions['mode']) ?? defaultFieldMode,
        palette: (str(k.palette) as HeatmapPalette) ?? 'viridis',
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'triplot':
    case 'tripcolor':
    case 'tricontour':
    case 'tricontourf': {
      const rawPts = k.points ?? a[0];
      const pts: Array<[number, number, number]> = Array.isArray(rawPts)
        ? rawPts
            .filter((p) => Array.isArray(p) && p.length >= 2)
            .map((p) => [
              num((p as DslValue[])[0], 0),
              num((p as DslValue[])[1], 0),
              num((p as DslValue[])[2], 0),
            ])
        : [];
      const fallbackTriMode: TriPlotOptions['mode'] =
        name === 'triplot' || name === 'tripcolor' || name === 'tricontour' || name === 'tricontourf'
          ? (name as TriPlotOptions['mode'])
          : 'tripcolor';
      drawTriPlot(d, pts, {
        mode: (str(k.mode) as TriPlotOptions['mode']) ?? fallbackTriMode,
        palette: (str(k.palette) as HeatmapPalette) ?? 'plasma',
        title: str(k.title),
        subtitle: str(k.subtitle),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
      });
      break;
    }

    case 'plot3d':
    case 'bar3d':
    case 'voxels': {
      const default3dMode: Plot3DOptions['mode'] =
        name === 'bar3d' ? 'bar3d' : name === 'voxels' ? 'voxels' : 'surface';
      drawPlot3D(d, {
        mode: (str(k.mode ?? a[0]) as Plot3DOptions['mode']) ?? default3dMode,
        palette: (str(k.palette) as HeatmapPalette) ?? 'viridis',
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'clustermap': {
      drawClusterMap(d, numMatrix(k.matrix ?? k.data ?? a[0]), {
        rows: k.rows ? strArray(k.rows) : undefined,
        cols: k.cols ? strArray(k.cols) : undefined,
        palette: (str(k.palette) as HeatmapPalette) ?? 'diverging',
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'pairplot': {
      const series = parseSeriesList(d, k.features ?? k.series ?? a[0]);
      drawPairPlot(d, series, {
        title: str(k.title),
        subtitle: str(k.subtitle),
        colors: k.colors ? strArray(k.colors) : undefined,
      });
      break;
    }

    // ---- Geology & Earth Sciences ----
    case 'layer': {
      const list = (d.state.geoLayers as StrataLayer[] | undefined) ?? [];
      list.push({
        name: str(k.name ?? a[0]) ?? `Unit ${list.length + 1}`,
        lithology: str(k.lithology ?? k.type ?? a[1]) as LithologyType | undefined,
        thickness: optNum(k.thickness ?? a[2]) ?? 1,
        color: str(k.color),
      });
      d.state.geoLayers = list;
      break;
    }

    case 'strata': {
      const layers = parseStrataLayers(d, k.layers ?? a[0]);
      drawStrata(d, layers, {
        foldAmplitude: optNum(k.foldAmplitude ?? k.fold),
        foldFrequency: optNum(k.foldFrequency),
        dip: optNum(k.dip),
        showLegend: bool(k.legend ?? k.showLegend, true),
        title: str(k.title),
      });
      break;
    }

    case 'fault': {
      const layers = parseStrataLayers(d, k.layers);
      drawFault(
        d,
        (str(k.type ?? a[0]) as 'normal' | 'reverse' | 'strike-slip') ?? 'normal',
        {
          throwDist: optNum(k.throw ?? k.throwDist ?? a[1]),
          layers: layers.length > 0 ? layers : undefined,
          label: str(k.label ?? k.title),
        }
      );
      break;
    }

    case 'earthlayers': {
      drawEarthLayers(d, optNum(k.cx ?? a[0]), optNum(k.cy ?? a[1]), optNum(k.r ?? a[2]), {
        title: str(k.title),
        showLabels: bool(k.labels ?? k.showLabels, true),
      });
      break;
    }

    case 'geoblock': {
      const layers = parseStrataLayers(d, k.layers ?? a[0]);
      drawGeoBlock(d, layers, {
        depth: optNum(k.depth),
        intrusion: bool(k.intrusion, false),
        title: str(k.title),
      });
      break;
    }

    case 'contourmap': {
      drawContourMap(d, optNum(k.cx ?? a[0]), optNum(k.cy ?? a[1]), {
        rings: optNum(k.rings ?? a[2]),
        interval: optNum(k.interval),
        baseElevation: optNum(k.base ?? k.baseElevation),
        title: str(k.title),
      });
      break;
    }

    // ---- Custom SVG & Fallback Pipeline ----
    case 'customsvg': {
      drawCustomSvg(d, str(k.svg ?? k.markup ?? a[0]) ?? '', {
        x: optNum(k.x),
        y: optNum(k.y),
        width: optNum(k.width ?? k.w),
        height: optNum(k.height ?? k.h),
        scale: optNum(k.scale),
        remapTheme: k.remapTheme !== undefined ? bool(k.remapTheme, true) : undefined,
        grid: bool(k.grid, false),
        frame: bool(k.frame, false),
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'embedpath': {
      drawEmbedPath(d, str(k.d ?? k.path ?? a[0]) ?? '', {
        x: optNum(k.x),
        y: optNum(k.y),
        width: optNum(k.width ?? k.w),
        height: optNum(k.height ?? k.h),
        scale: optNum(k.scale),
        fill: str(k.fill),
        stroke: str(k.stroke ?? k.color),
        strokeWidth: optNum(k.strokeWidth),
        grid: bool(k.grid, false),
        frame: bool(k.frame, false),
        highlight: optStrArray(k.highlight),
        title: str(k.title),
        subtitle: str(k.subtitle),
      });
      break;
    }

    case 'schematicfallback': {
      drawSchematicFallback(d, {
        topic: str(k.topic ?? a[0]),
        title: str(k.title),
        subtitle: str(k.subtitle),
        direction: str(k.direction) as 'RIGHT' | 'DOWN' | 'LEFT' | 'UP' | undefined,
      });
      break;
    }

    default:
      // Unknown commands are gracefully ignored so forgiving DSL blocks never crash live previews
      break;
  }
}

function prepareParsedDiagramOptions(
  parsed: ParsedAdScript,
  rawSource: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
) {
  const meta = fenceMetaRaw !== undefined ? parseFenceMeta(fenceMetaRaw) : undefined;
  const mergedMeta = {
    align: meta?.align ?? parsed.align ?? options.meta?.align ?? 'center',
    width: meta?.width ?? parsed.figWidth ?? options.meta?.width,
    caption: meta?.caption ?? parsed.caption ?? options.meta?.caption,
    theme: meta?.theme ?? options.theme ?? parsed.theme ?? options.meta?.theme,
    domain: meta?.domain ?? options.domain ?? parsed.domain ?? options.meta?.domain ?? 'core',
    className: meta?.className ?? options.meta?.className,
    title: meta?.title ?? options.title ?? parsed.title ?? options.meta?.title,
    raw: meta?.raw ?? options.meta?.raw ?? '',
  };

  const hasAnatomyPlate =
    mergedMeta.domain === 'bio' &&
    parsed.commands.some((c) =>
      [
        'anatomy',
        'heart',
        'respiratory',
        'digestive',
        'brain',
        'reproductive',
        'skeletal',
        'muscular',
        'lymphatic',
        'urinary',
        'endocrine',
        'integumentary',
        'sensory',
        'nephron',
        'neuron',
        'sarcomere',
      ].includes(c.name.toLowerCase())
    );

  const renderOpts: RenderOptions = {
    width: options.width ?? parsed.width ?? (hasAnatomyPlate ? 820 : 600),
    height: options.height ?? parsed.height ?? (hasAnatomyPlate ? 560 : 380),
    padding: options.padding ?? parsed.padding ?? (hasAnatomyPlate ? 18 : 24),
    theme: mergedMeta.theme,
    domain: mergedMeta.domain,
    title: mergedMeta.title,
    idSeed: options.idSeed ?? `${mergedMeta.raw}\n${rawSource}`,
    meta: mergedMeta,
  };

  return { parsed, renderOpts, mergedMeta };
}

function prepareDiagramOptions(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
) {
  const parsed = parseAdScript(script);
  return prepareParsedDiagramOptions(parsed, script, options, fenceMetaRaw);
}

/**
 * Compiles a multi-diagram `.ad` document asynchronously into an ordered sequence
 * of rendered diagram blocks and optional document prose blocks.
 */
export async function renderAdDocument(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<RenderDocumentItem[]> {
  const items = parseAdDocument(script);
  const rendered: RenderDocumentItem[] = [];

  for (const item of items) {
    if (item.kind === 'prose') {
      rendered.push({ kind: 'prose', prose: item.prose, startLine: item.prose.line, endLine: item.prose.line });
      continue;
    }

    const { parsed, renderOpts, mergedMeta } = prepareParsedDiagramOptions(
      item.parsed,
      item.rawSource,
      options,
      fenceMetaRaw
    );
    const diagram = await AkshaDiagram.create(renderOpts);
    if (parsed.direction) {
      getArchState(diagram).direction = parsed.direction;
    }
    for (const cmd of parsed.commands) {
      executeCommand(diagram, cmd);
    }
    await flushArchGraph(diagram);
    const result = diagram.toResult(mergedMeta);
    rendered.push({
      kind: 'diagram',
      index: item.index,
      result,
      title: mergedMeta.title,
      caption: mergedMeta.caption,
      startLine: item.startLine,
      endLine: item.endLine,
    });
  }

  return rendered;
}

/**
 * Compiles a multi-diagram `.ad` document synchronously.
 */
export function renderAdDocumentSync(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): RenderDocumentItem[] {
  const items = parseAdDocument(script);
  const rendered: RenderDocumentItem[] = [];

  for (const item of items) {
    if (item.kind === 'prose') {
      rendered.push({ kind: 'prose', prose: item.prose, startLine: item.prose.line, endLine: item.prose.line });
      continue;
    }

    const { parsed, renderOpts, mergedMeta } = prepareParsedDiagramOptions(
      item.parsed,
      item.rawSource,
      options,
      fenceMetaRaw
    );
    const diagram = new AkshaDiagram(renderOpts);
    if (parsed.direction) {
      getArchState(diagram).direction = parsed.direction;
    }
    for (const cmd of parsed.commands) {
      executeCommand(diagram, cmd);
    }
    flushArchGraphSync(diagram);
    const result = diagram.toResult(mergedMeta);
    rendered.push({
      kind: 'diagram',
      index: item.index,
      result,
      title: mergedMeta.title,
      caption: mergedMeta.caption,
      startLine: item.startLine,
      endLine: item.endLine,
    });
  }

  return rendered;
}

function documentItemsToHtml(items: RenderDocumentItem[]): string {
  const parts: string[] = [];
  for (const item of items) {
    if (item.kind === 'prose' && item.prose) {
      const p = item.prose;
      const txt = renderInlineRichTextHtml(p.text);
      if (p.kind === 'h1') parts.push(`<h1 class="ad-doc-h1">${txt}</h1>`);
      else if (p.kind === 'h2' || p.kind === 'section') parts.push(`<h2 class="ad-doc-h2">${txt}</h2>`);
      else if (p.kind === 'h3' || p.kind === 'heading') parts.push(`<h3 class="ad-doc-h3">${txt}</h3>`);
      else if (p.kind === 'h4') parts.push(`<h4 class="ad-doc-h4">${txt}</h4>`);
      else if (p.kind === 'divider') parts.push('<hr class="ad-doc-divider" />');
      else if (p.kind === 'note') parts.push(`<aside class="ad-doc-note"><strong>Note:</strong> ${txt}</aside>`);
      else parts.push(`<p class="ad-doc-p">${txt}</p>`);
    } else if (item.kind === 'diagram' && item.result) {
      parts.push(item.result.html);
    }
  }
  return `<article class="ad-document">\n${parts.join('\n')}\n</article>`;
}

/**
 * Compiles a multi-diagram `.ad` document asynchronously into an HTML `<article>` containing headings (`h1`..`h4`), paragraphs (`p`), notes, and rendered `<figure>` diagrams.
 */
export async function renderAdDocumentHtml(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<{ html: string; items: RenderDocumentItem[] }> {
  const items = await renderAdDocument(script, options, fenceMetaRaw);
  return { html: documentItemsToHtml(items), items };
}

/**
 * Compiles a multi-diagram `.ad` document synchronously into an HTML `<article>` containing headings (`h1`..`h4`), paragraphs (`p`), notes, and rendered `<figure>` diagrams.
 */
export function renderAdDocumentHtmlSync(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): { html: string; items: RenderDocumentItem[] } {
  const items = renderAdDocumentSync(script, options, fenceMetaRaw);
  return { html: documentItemsToHtml(items), items };
}

/**
 * Compiles an `ad` DSL script asynchronously into SVG and wrapped `<figure>` HTML.
 * Supports all domains including async `elkjs` graph layout for `arch` diagrams,
 * and dynamically loads `svgdom` when running in Node.js.
 */
export async function renderAd(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): Promise<RenderResult> {
  const { parsed, renderOpts, mergedMeta } = prepareDiagramOptions(script, options, fenceMetaRaw);
  const diagram = await AkshaDiagram.create(renderOpts);

  if (parsed.direction) {
    getArchState(diagram).direction = parsed.direction;
  }

  for (const cmd of parsed.commands) {
    executeCommand(diagram, cmd);
  }

  await flushArchGraph(diagram);
  return diagram.toResult(mergedMeta);
}

/**
 * Compiles an `ad` DSL script synchronously into SVG and wrapped `<figure>` HTML.
 * Uses a deterministic synchronous layered layout fallback for `arch` diagrams.
 */
export function renderAdSync(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
): RenderResult {
  const { parsed, renderOpts, mergedMeta } = prepareDiagramOptions(script, options, fenceMetaRaw);
  const diagram = new AkshaDiagram(renderOpts);

  if (parsed.direction) {
    getArchState(diagram).direction = parsed.direction;
  }

  for (const cmd of parsed.commands) {
    executeCommand(diagram, cmd);
  }

  flushArchGraphSync(diagram);
  return diagram.toResult(mergedMeta);
}
