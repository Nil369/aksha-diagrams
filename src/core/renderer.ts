import type {
  DslCommand,
  DslValue,
  PointInput,
  RenderOptions,
  RenderResult,
} from '../types.js';
import { AkshaDiagram } from './canvas.js';
import { parseFenceMeta } from './layout.js';
import { parseAdScript } from './parser.js';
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
  type LogicGateType,
} from '../domains/physics.js';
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
} from '../domains/math.js';
import {
  drawElectronArrow,
  drawEnergyDiagram,
  drawMolecule,
  drawOrbital,
  drawReactionArrow,
  drawTitrationCurve,
  type OrbitalType,
} from '../domains/chem.js';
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
} from '../domains/bio.js';
import {
  flushArchGraph,
  flushArchGraphSync,
  getArchState,
  registerArchEdge,
  registerArchNode,
  type ArchNodeType,
} from '../domains/arch.js';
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
  type BubblePoint,
  type DataSeries,
  type PieSlice,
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

    // ---- Biology ----
    case 'bilayer': {
      drawBilayer(d, point(k.from ?? a[0], [40, 160]), point(k.to ?? a[1], [560, 160]), {
        spacing: optNum(k.spacing),
        headRadius: optNum(k.headRadius),
        tailLength: optNum(k.tailLength),
        wave: optNum(k.wave),
        headColor: str(k.headColor ?? k.color),
        tailColor: str(k.tailColor),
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

    case 'heart': {
      drawHumanHeart(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'respiratory': {
      drawRespiratorySystem(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'digestive': {
      drawDigestiveSystem(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'brain': {
      drawHumanBrain(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'reproductive': {
      drawReproductiveSystem(d, {
        type: str(k.type ?? a[0]) as 'female' | 'male' | undefined,
        cx: optNum(k.cx ?? k.x),
        cy: optNum(k.cy ?? k.y),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'skeletal': {
      drawSkeletalSystem(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'muscular': {
      drawMuscularSystem(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'lymphatic': {
      drawLymphaticSystem(d, {
        cx: optNum(k.cx ?? k.x ?? a[0]),
        cy: optNum(k.cy ?? k.y ?? a[1]),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
      break;
    }

    case 'plant': {
      drawPlantDiagram(d, {
        type: str(k.type ?? a[0]) as 'cell' | 'flower' | 'photosynthesis' | undefined,
        cx: optNum(k.cx ?? k.x),
        cy: optNum(k.cy ?? k.y),
        scale: optNum(k.scale),
        showLabels: bool(k.labels ?? k.showLabels, true),
        title: str(k.title),
      });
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

    // ---- Data Visualization & Explanatory Diagrams ----
    case 'series': {
      const list = (d.state.dataSeries as DataSeries[] | undefined) ?? [];
      list.push({
        name: str(k.name ?? a[0]) ?? `Series ${list.length + 1}`,
        values: numArray(k.values ?? a[1]),
        color: str(k.color ?? a[2]),
      });
      d.state.dataSeries = list;
      break;
    }

    case 'barchart': {
      const cats = strArray(k.categories ?? k.x ?? a[0]);
      const series = parseSeriesList(d, k.series ?? a[1]);
      drawBarChart(d, cats, series, {
        title: str(k.title),
        yLabel: str(k.yLabel),
        stacked: bool(k.stacked, false),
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
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        area: bool(k.area, isStacked),
        stacked: isStacked,
        colors: k.colors ? strArray(k.colors) : undefined,
        showPoints: bool(k.points ?? k.showPoints, true),
        showLegend: bool(k.legend ?? k.showLegend, true),
      });
      break;
    }

    case 'histogram': {
      drawHistogram(d, numArray(k.counts ?? k.values ?? a[0]), {
        title: str(k.title ?? a[1]),
        color: str(k.color),
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        binLabels: k.labels ? strArray(k.labels) : undefined,
      });
      break;
    }

    case 'heatmap': {
      drawHeatmap(d, numMatrix(k.matrix ?? k.data ?? a[0]), {
        rowLabels: k.rows ? strArray(k.rows) : k.rowLabels ? strArray(k.rowLabels) : undefined,
        colLabels: k.cols ? strArray(k.cols) : k.colLabels ? strArray(k.colLabels) : undefined,
        title: str(k.title),
        palette: (str(k.palette) as 'diverging' | 'sequential') ?? 'diverging',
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
        xLabel: str(k.xLabel),
        yLabel: str(k.yLabel),
        minRadius: optNum(k.minRadius),
        maxRadius: optNum(k.maxRadius),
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

    default:
      // Unknown commands are gracefully ignored so forgiving DSL blocks never crash live previews
      break;
  }
}

function prepareDiagramOptions(
  script: string,
  options: RenderOptions = {},
  fenceMetaRaw?: string
) {
  const parsed = parseAdScript(script);
  const meta = fenceMetaRaw !== undefined ? parseFenceMeta(fenceMetaRaw) : undefined;
  const mergedMeta = {
    align: meta?.align ?? options.meta?.align ?? 'center',
    width: meta?.width ?? options.meta?.width,
    caption: meta?.caption ?? options.meta?.caption,
    theme: meta?.theme ?? options.theme ?? parsed.theme ?? options.meta?.theme,
    domain: meta?.domain ?? options.domain ?? parsed.domain ?? options.meta?.domain ?? 'core',
    className: meta?.className ?? options.meta?.className,
    title: meta?.title ?? options.title ?? parsed.title ?? options.meta?.title,
    raw: meta?.raw ?? options.meta?.raw ?? '',
  };

  const renderOpts: RenderOptions = {
    width: options.width ?? parsed.width ?? 600,
    height: options.height ?? parsed.height ?? 380,
    padding: options.padding ?? parsed.padding ?? 24,
    theme: mergedMeta.theme,
    domain: mergedMeta.domain,
    title: mergedMeta.title,
    idSeed: options.idSeed ?? `${mergedMeta.raw}\n${script}`,
    meta: mergedMeta,
  };

  return { parsed, renderOpts, mergedMeta };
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
