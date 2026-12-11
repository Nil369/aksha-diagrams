import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function readJson(relPath) {
  return JSON.parse(readFileSync(resolve(rootDir, relPath), 'utf8'));
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const domainsSpec = readJson('language/specification/domains.json');
const keywordsSpec = readJson('language/specification/keywords.json');
const typesSpec = readJson('language/specification/types.json');
const primitivesSpec = readJson('language/specification/primitives.json');

// Collect all directives & block keywords
const directiveNames = [];
for (const d of keywordsSpec.directives) {
  directiveNames.push(d.name, ...(d.aliases ?? []));
}
const blockKeywordNames = keywordsSpec.blockKeywords.map((b) => b.name);

// Collect all primitive names and aliases (excluding 'group' which is a block keyword)
const primitiveNames = [];
for (const p of primitivesSpec.primitives) {
  if (p.name !== 'group') {
    primitiveNames.push(p.name);
  }
  for (const alias of p.aliases ?? []) {
    if (!primitiveNames.includes(alias)) {
      primitiveNames.push(alias);
    }
  }
}

// Collect domain identifiers and aliases
const domainNames = [];
for (const dom of domainsSpec.domains) {
  domainNames.push(dom.id, ...(dom.aliases ?? []));
}

// Collect enum values & literal constants
const enumValues = new Set([
  ...keywordsSpec.literals.themes,
  ...keywordsSpec.literals.directions,
]);
for (const values of Object.values(typesSpec.enums)) {
  for (const v of values) {
    if (/^[a-zA-Z_][\w-]*$/.test(v)) {
      enumValues.add(v);
    }
  }
}

const sortLongestFirst = (arr) => [...new Set(arr)].sort((a, b) => b.length - a.length);

const directiveRegex = `(?i)\\b(?:${sortLongestFirst(directiveNames).map(escapeRegex).join('|')})\\b`;
const blockKeywordRegex = `(?i)\\b(?:${sortLongestFirst(blockKeywordNames).map(escapeRegex).join('|')})\\b`;
const primitiveRegex = `(?i)\\b(?:${sortLongestFirst(primitiveNames).map(escapeRegex).join('|')})\\b`;
const domainRegex = `(?i)\\b(?:${sortLongestFirst(domainNames).map(escapeRegex).join('|')})\\b`;
const enumRegex = `\\b(?:${sortLongestFirst([...enumValues]).map(escapeRegex).join('|')})\\b`;

const tmGrammar = {
  $schema: 'https://raw.githubusercontent.com/martinring/tmlanguage/master/tmlanguage.json',
  name: 'Aksha Diagrams',
  scopeName: 'source.ad',
  fileTypes: ['ad'],
  patterns: [
    { include: '#comments' },
    { include: '#group-block' },
    { include: '#directives' },
    { include: '#strings' },
    { include: '#primitives' },
    { include: '#parameters' },
    { include: '#constants' },
    { include: '#numbers' },
    { include: '#arrays' },
    { include: '#punctuation' },
  ],
  repository: {
    comments: {
      patterns: [
        {
          name: 'comment.line.number-sign.aksha',
          match: '(?:^|(?<=\\s))#.*$',
        },
        {
          name: 'comment.line.double-slash.aksha',
          match: '(?:^|(?<=\\s))//.*$',
        },
      ],
    },
    'group-block': {
      begin: '(?i)\\b(group)\\b',
      beginCaptures: {
        1: { name: 'keyword.control.aksha' },
      },
      end: '(?:\\}|(?i)\\bend\\b)',
      endCaptures: {
        0: { name: 'keyword.control.aksha' },
      },
      patterns: [
        { include: '#comments' },
        { include: '#group-block' },
        { include: '#strings' },
        { include: '#primitives' },
        { include: '#parameters' },
        { include: '#constants' },
        { include: '#numbers' },
        { include: '#arrays' },
        { include: '#punctuation' },
      ],
    },
    directives: {
      patterns: [
        {
          name: 'keyword.control.aksha',
          match: blockKeywordRegex,
        },
        {
          name: 'keyword.control.directive.aksha',
          match: directiveRegex,
        },
      ],
    },
    primitives: {
      patterns: [
        {
          name: 'entity.name.function.aksha',
          match: primitiveRegex,
        },
      ],
    },
    parameters: {
      patterns: [
        {
          name: 'variable.parameter.aksha',
          match: '\\b[a-zA-Z_][\\w-]*(?=\\s*=)',
        },
      ],
    },
    strings: {
      patterns: [
        {
          name: 'string.quoted.double.aksha',
          begin: '"',
          end: '"',
          patterns: [
            {
              name: 'constant.character.escape.aksha',
              match: '\\\\.',
            },
            {
              name: 'constant.other.color.rgb-value.aksha',
              match: '#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b',
            },
            {
              name: 'markup.italic.math.aksha',
              match: '\\$[^$]+\\$',
            },
          ],
        },
        {
          name: 'string.quoted.single.aksha',
          begin: "'",
          end: "'",
          patterns: [
            {
              name: 'constant.character.escape.aksha',
              match: '\\\\.',
            },
            {
              name: 'constant.other.color.rgb-value.aksha',
              match: '#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b',
            },
            {
              name: 'markup.italic.math.aksha',
              match: '\\$[^$]+\\$',
            },
          ],
        },
      ],
    },
    constants: {
      patterns: [
        {
          name: 'constant.language.boolean.aksha',
          match: '\\b(?:true|false)\\b',
        },
        {
          name: 'constant.language.null.aksha',
          match: '\\bnull\\b',
        },
        {
          name: 'support.type.domain.aksha',
          match: domainRegex,
        },
        {
          name: 'constant.language.enum.aksha',
          match: enumRegex,
        },
      ],
    },
    numbers: {
      patterns: [
        {
          name: 'constant.numeric.aksha',
          match: '(?<![a-zA-Z_])[+-]?(?:\\d+\\.\\d+|\\d+|\\.\\d+)(?:[eE][+-]?\\d+)?\\b',
        },
      ],
    },
    arrays: {
      begin: '\\[',
      beginCaptures: {
        0: { name: 'punctuation.section.brackets.begin.aksha' },
      },
      end: '\\]',
      endCaptures: {
        0: { name: 'punctuation.section.brackets.end.aksha' },
      },
      patterns: [
        { include: '#strings' },
        { include: '#constants' },
        { include: '#numbers' },
        { include: '#arrays' },
        { include: '#punctuation' },
      ],
    },
    punctuation: {
      patterns: [
        {
          name: 'keyword.operator.assignment.aksha',
          match: '=',
        },
        {
          name: 'punctuation.separator.comma.aksha',
          match: ',',
        },
        {
          name: 'punctuation.section.parens.begin.aksha',
          match: '\\(',
        },
        {
          name: 'punctuation.section.parens.end.aksha',
          match: '\\)',
        },
        {
          name: 'punctuation.section.braces.begin.aksha',
          match: '\\{',
        },
        {
          name: 'punctuation.section.braces.end.aksha',
          match: '\\}',
        },
      ],
    },
  },
};

mkdirSync(resolve(rootDir, 'language/grammar'), { recursive: true });
writeFileSync(
  resolve(rootDir, 'language/grammar/aksha-diagrams.tmLanguage.json'),
  `${JSON.stringify(tmGrammar, null, 2)}\n`,
  'utf8'
);

// Generate domain-organized snippets from primitives.json + canonical domain templates
const snippets = {
  'Physics: Harmonic Oscillator Template': {
    prefix: 'ad-physics-oscillator',
    description: 'Complete spring-mass harmonic oscillator diagram (Physics)',
    body: [
      'domain physics',
      'size ${1:520} ${2:260}',
      'wall(40, 50, 160, orientation="vertical")',
      'spring(from=[40, 130], to=[210, 130], coils=${3:9}, label="\\$k\\$")',
      'mass(210, 96, 86, 68, label="\\$m\\$")',
      'vector([296, 130], [420, 130], label="\\$F = -kx\\$", color="#ef4444")',
    ],
  },
  'Physics: Inclined Plane Template': {
    prefix: 'ad-physics-incline',
    description: 'Inclined plane with mass and force vectors (Physics)',
    body: [
      'domain physics',
      'size ${1:480} ${2:300}',
      'incline(${3:30}, x=70, y=245, width=300)',
      'mass(175, 128, 64, 44, label="\\$m\\$", rotate=-${3:30})',
      'vector([207, 150], [207, 230], label="\\$mg\\$", color="#dc2626")',
      'vector([207, 150], [167, 82], label="\\$N\\$", color="#2563eb")',
    ],
  },
  'Physics: RC Circuit Template': {
    prefix: 'ad-physics-circuit',
    description: 'Series RC circuit with voltage source, resistor, capacitor, and ground (Physics)',
    body: [
      'domain physics',
      'size ${1:520} ${2:240}',
      'voltageSource([60, 160], [60, 60], type="dc", label="\\$V_s\\$")',
      'resistor([60, 60], [240, 60], label="\\$R\\$")',
      'capacitor([240, 60], [400, 60], label="\\$C\\$")',
      'line([400, 60], [400, 160])',
      'line([60, 160], [400, 160])',
      'ground(240, 160)',
    ],
  },
  'Chemistry: Reaction Scheme Template': {
    prefix: 'ad-chem-reaction',
    description: 'SMILES reaction scheme with reversible arrow (Chemistry)',
    body: [
      'domain chem',
      'size ${1:560} ${2:240}',
      'molecule("${3:CC(=O)O}", x=110, y=115, scale=0.85, label="${4:Reactant}")',
      'reactionArrow([190, 115], [340, 115], top="${5:Conditions}", bottom="${6:Heat}", reversible=${7|false,true|})',
      'molecule("${8:CC(=O)OCC}", x=440, y=115, scale=0.85, label="${9:Product}")',
    ],
  },
  'Mathematics: Function Plot & Integral Template': {
    prefix: 'ad-math-plot',
    description: 'Cartesian axes with curve plot, shaded integral area, and tangent (Mathematics)',
    body: [
      'domain math',
      'size ${1:560} ${2:320}',
      'axes(x=[${3:-1}, ${4:5}], y=[${5:-1}, ${6:4}], grid=true, xLabel="x", yLabel="y")',
      'area("${7:0.35*x^2 + 0.4}", from=${8:0.5}, to=${9:3.5}, color="#10b981")',
      'plot("${7:0.35*x^2 + 0.4}", label="\\$f(x)\\$", color="#2563eb")',
      'tangent("${7:0.35*x^2 + 0.4}", at=${10:2.2}, label="Tangent")',
    ],
  },
  'Biology: Human Heart Atlas Template': {
    prefix: 'ad-bio-heart',
    description: 'Interactive cardiovascular human heart anterior plate with structure highlighting (Biology)',
    body: [
      'domain biology',
      'size ${1:820} ${2:560}',
      'theme ${3|light,default,dark,blueprint,paper|}',
      'title "${4:Human Heart — Anterior Frontal View}"',
      'caption "${5:Figure 2.1: Interactive cardiovascular plate — hover structures in Preview or toggle quiz labels.}"',
      '',
      'heart(',
      '  view="${6|anterior,posterior,cross-section,valves,conduction|}",',
      '  labels=${7|true,false|},',
      '  highlight=["${8:left-ventricle}", "${9:aortic-arch}"]',
      ')',
    ],
  },
  'Biology: Anatomy System Plate Template': {
    prefix: 'ad-bio-anatomy',
    description: 'Publication human anatomy atlas plate across any of the 12 body systems (Biology)',
    body: [
      'domain biology',
      'size ${1:900} ${2:680}',
      'theme ${3|light,paper,dark,blueprint,default|}',
      'title "${4:Human Anatomy System}"',
      'caption "${5:Figure 1.1: Anatomical structure plate.}"',
      '',
      'anatomy(',
      '  "${6|human-urinary-system,human-skeletal-system,human-muscular-system,human-digestive-system,human-nervous-system,human-respiratory-system,human-endocrine-system,human-lymphatic-system,human-skin,human-eye,human-heart,human-neuron|}",',
      '  view="${7|anterior,posterior,cross-section,sagittal,longitudinal|}",',
      '  labels=${8|true,false|},',
      '  legend=${9|true,false|},',
      '  detail="${10|high,standard,schematic|}"',
      ')',
    ],
  },
  'Biology: Membrane & Pathway Template': {
    prefix: 'ad-bio-pathway',
    description: 'Signaling pathway nodes and activation/inhibition edges (Biology)',
    body: [
      'domain bio',
      'size ${1:600} ${2:260}',
      'pathwayNode("a", "${3:Ligand}", shape="metabolite", x=100, y=130)',
      'pathwayNode("b", "${4:Receptor}", shape="receptor", x=290, y=130)',
      'pathwayNode("c", "${5:Kinase}", shape="enzyme", x=480, y=130)',
      'pathwayEdge("a", "b", type="activate", label="bind")',
      'pathwayEdge("b", "c", type="activate", label="signal")',
    ],
  },
  'Data: Violin & Distribution Plot Template': {
    prefix: 'ad-data-violin',
    description: 'Publication violin plot with Seaborn-style palette (Data Visualization)',
    body: [
      'domain data',
      'size ${1:640} ${2:340}',
      'theme ${3|paper,light,dark,default,blueprint|}',
      'title "${4:Experimental Distribution}"',
      'caption "${5:Figure 3.1: Violin density plot across groups.}"',
      '',
      'violinPlot(',
      '  title="${4:Experimental Distribution}",',
      '  groups=[',
      '    ["${6:Control}", [${7:42, 48, 51, 55, 59, 64}]],',
      '    ["${8:Treatment}", [${9:21, 24, 26, 29, 31, 35}]]',
      '  ],',
      '  palette="${10|pastel,viridis,deep,colorblind,muted|}"',
      ')',
    ],
  },
  'General: Multi-Diagram .ad Notebook Template': {
    prefix: 'ad-notebook',
    description: 'Multi-figure .ad document with h1/h2 headings, p() paragraphs, notes, and figure captions',
    body: [
      'h1("${1:Document Title}")',
      'p("${2:Introductory paragraph explaining the figures below.}")',
      'h2("${3:Section 1: Overview}")',
      '',
      'domain ${4|physics,bio,math,chem,data,arch,geo|}',
      'size ${5:600} ${6:280}',
      'theme ${7|light,paper,blueprint,dark,default|}',
      'title "${8:Figure 1 Title}"',
      'caption "${9:Figure 1: Descriptive figure caption.}"',
      '$0',
      '',
      '---',
      '',
      'h2("${10:Section 2: Second Model}")',
      'p("${11:Additional narrative analysis between figures.}")',
      'domain ${12|physics,bio,math,chem,data,arch,geo|}',
      'size ${13:600} ${14:280}',
      'theme ${15|blueprint,light,paper,dark,default|}',
      'title "${16:Figure 2 Title}"',
      'caption "${17:Figure 2: Second independent diagram canvas.}"',
    ],
  },
  'Document: H1 Heading': {
    prefix: 'h1',
    description: 'Insert top-level H1 heading inside a .ad document',
    body: ['h1("${1:Document Title}")'],
  },
  'Document: H2 Heading': {
    prefix: 'h2',
    description: 'Insert H2 section heading inside a .ad document',
    body: ['h2("${1:Section Heading}")'],
  },
  'Document: H3 Subheading': {
    prefix: 'h3',
    description: 'Insert H3 subheading inside a .ad document',
    body: ['h3("${1:Subsection Heading}")'],
  },
  'Document: H4 Subheading': {
    prefix: 'h4',
    description: 'Insert H4 minor heading inside a .ad document',
    body: ['h4("${1:Minor Heading}")'],
  },
  'Document: Paragraph p()': {
    prefix: 'p',
    description: 'Insert plain body paragraph inside a .ad document',
    body: ['p("${1:Write explanatory paragraph text here.}")'],
  },
  'Document: Horizontal Divider divider()': {
    prefix: 'divider',
    description: 'Insert a horizontal rule divider line (equivalent to Markdown ---) between diagrams and sections',
    body: ['divider()'],
  },
  'Architecture: ELK System Diagram Template': {
    prefix: 'ad-arch-system',
    description: 'ELK auto-routed software architecture diagram (Architecture)',
    body: [
      'domain arch',
      'theme ${1|blueprint,default,dark,light,paper|}',
      'direction ${2|RIGHT,DOWN,LEFT,UP|}',
      'size ${3:680} ${4:280}',
      'node("client", "${5:Web App}", type="client")',
      'node("api", "${6:API Gateway}", type="gateway")',
      'node("db", "${7:PostgreSQL}", type="db")',
      'edge("client", "api", label="HTTPS")',
      'edge("api", "db", label="Query")',
    ],
  },
  'Data: Grouped Bar Chart Template': {
    prefix: 'ad-data-barchart',
    description: 'Grouped bar chart with series (Data Visualization)',
    body: [
      'domain data',
      'size ${1:560} ${2:320}',
      'series("${3:Series A}", [${4:50, 45, 62, 45}])',
      'series("${5:Series B}", [${6:65, 37, 53, 53}])',
      'barChart(categories=[${7:"Q1", "Q2", "Q3", "Q4"}], title="${8:Comparison}", yLabel="${9:Value}")',
    ],
  },
  'Geology: Folded Strata Template': {
    prefix: 'ad-geo-strata',
    description: 'Stratigraphic cross-section with lithology patterns (Geology)',
    body: [
      'domain geo',
      'size ${1:620} ${2:320}',
      'layer("Alluvium", lithology="alluvium", thickness=0.9)',
      'layer("Sandstone", lithology="sandstone", thickness=1.3)',
      'layer("Limestone", lithology="limestone", thickness=1.4)',
      'layer("Shale", lithology="shale", thickness=1.2)',
      'strata(foldAmplitude=${3:16}, foldFrequency=${4:1.8}, title="${5:Folded Strata}")',
    ],
  },
  'General: Empty Aksha Diagram': {
    prefix: 'ad-general-diagram',
    description: 'Minimal .ad diagram header with domain, theme, and size',
    body: [
      'domain ${1|core,physics,math,chem,bio,arch,data,geo|}',
      'theme ${2|default,light,dark,blueprint,paper|}',
      'size ${3:600} ${4:380}',
      '$0',
    ],
  },
};

// Also add a snippet for every primitive in primitives.json
for (const prim of primitivesSpec.primitives) {
  const domainTitle = prim.domain.charAt(0).toUpperCase() + prim.domain.slice(1);
  const key = `${domainTitle}: ${prim.name}`;
  const argsList = prim.args && prim.args.length > 0
    ? prim.args.map((argName, i) => {
        const p = prim.params[argName];
        if (!p) return `\${${i + 1}:${argName}}`;
        if (p.type === 'enum' && typesSpec.enums[p.enum]) {
          return `"$\{${i + 1}|${typesSpec.enums[p.enum].join(',')}|}"`;
        }
        if (p.type === 'point') return `[$\{${i + 1}:100, 100}]`;
        if (p.type === 'range') return `[$\{${i + 1}:-5, 5}]`;
        if (p.type === 'array') return `[$\{${i + 1}:"A", "B"}]`;
        if (p.type === 'boolean') return `$\{${i + 1}|true,false|}`;
        if (p.type === 'number') return `$\{${i + 1}:${p.default ?? 0}}`;
        return `"$\{${i + 1}:${p.default ?? argName}}"`;
      }).join(', ')
    : '';

  const body = prim.isBlock
    ? [`${prim.name}(x=\${1:0}, y=\${2:0}) {`, '  $0', '}']
    : [`${prim.name}(${argsList})`];

  snippets[key] = {
    prefix: prim.name,
    description: `[${domainTitle}] ${prim.description}`,
    body,
  };
}

mkdirSync(resolve(rootDir, 'language/snippets'), { recursive: true });
writeFileSync(
  resolve(rootDir, 'language/snippets/aksha-diagrams.json'),
  `${JSON.stringify(snippets, null, 2)}\n`,
  'utf8'
);

// Sync to packages/vscode if present
const vscodeSyntaxesDir = resolve(rootDir, 'packages/vscode/syntaxes');
const vscodeSnippetsDir = resolve(rootDir, 'packages/vscode/snippets');
if (existsSync(resolve(rootDir, 'packages/vscode'))) {
  mkdirSync(vscodeSyntaxesDir, { recursive: true });
  mkdirSync(vscodeSnippetsDir, { recursive: true });
  copyFileSync(
    resolve(rootDir, 'language/grammar/aksha-diagrams.tmLanguage.json'),
    resolve(vscodeSyntaxesDir, 'aksha-diagrams.tmLanguage.json')
  );
  copyFileSync(
    resolve(rootDir, 'language/snippets/aksha-diagrams.json'),
    resolve(vscodeSnippetsDir, 'aksha-diagrams.json')
  );
}

console.log(
  `Synced language artifacts: ${primitivesSpec.primitives.length} primitives, ${Object.keys(snippets).length} snippets.`
);
