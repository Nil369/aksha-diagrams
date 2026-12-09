import { describe, expect, it } from 'vitest';
import { renderAd, renderAdSync } from '../src/index.js';

describe('Domain Modules (PCMB + Software Engineering)', () => {
  it('renders all Physics primitives including perpendicular-offset vectors and lenses', async () => {
    const res = await renderAd(`
      domain physics
      size 640 400
      wall(40, 40, 120, orientation="vertical")
      spring(from=[40, 100], to=[180, 100], coils=8)
      mass(180, 75, 60, 50, label="$m$")
      pulley(320, 90, 22, anchor="top", label="P1")
      incline(30, x=40, y=350, width=220)
      vector([240, 100], [340, 60], label="F_net", color="#ef4444")
      resistor(from=[360, 180], to=[480, 180], label="10 Ω")
      capacitor(from=[480, 180], to=[580, 180], label="5 µF")
      lens(480, 300, type="convex", height=110, focalLength=60)
      lens(560, 300, type="concave", height=110)
    `);

    expect(res.domain).toBe('physics');
    expect(res.svg).toContain('ad-physics-wall');
    expect(res.svg).toContain('ad-physics-spring');
    expect(res.svg).toContain('ad-physics-mass');
    expect(res.svg).toContain('ad-physics-pulley');
    expect(res.svg).toContain('ad-physics-incline');
    expect(res.svg).toContain('ad-physics-resistor');
    expect(res.svg).toContain('ad-physics-capacitor');
    expect(res.svg).toContain('ad-physics-lens');
    expect(res.svg).toContain('F_net');
  });

  it('renders Mathematics axes, mathjs plot, integral area, tangent, triangle, and angleArc', async () => {
    const res = await renderAd(`
      domain math
      axes(x=[-4, 4], y=[-2, 2], grid=true, xLabel="x", yLabel="y")
      area("sin(x) * exp(-0.2*x)", from=0, to=3.14, color="#2563eb")
      plot("sin(x) * exp(-0.2*x)", label="f(x)", color="#2563eb")
      tangent("sin(x) * exp(-0.2*x)", at=1.0, label="Slope")
      triangle([0, 0], [3, 0], [1, 1.5], angles=true)
      angleArc([0, 0], [2, 0], [1, 1], label="45°")
    `);

    expect(res.domain).toBe('math');
    expect(res.svg).toContain('ad-math-axes');
    expect(res.svg).toContain('ad-math-area');
    expect(res.svg).toContain('ad-math-plot');
    expect(res.svg).toContain('ad-math-tangent');
    expect(res.svg).toContain('ad-math-triangle');
  });

  it('renders Chemistry SMILES molecules via openchemlib, reactionArrow, and electronArrow', async () => {
    const res = await renderAd(`
      domain chem
      molecule("CC(=O)Oc1ccccc1C(=O)O", x=150, y=160, scale=0.9, label="Aspirin")
      reactionArrow([280, 160], [390, 160], top="H2O", bottom="heat", reversible=true)
      electronArrow([220, 110], [310, 110], bend=0.4)
      molecule("OC(=O)c1ccccc1O", x=480, y=160, scale=0.9, label="Salicylic Acid")
    `);

    expect(res.domain).toBe('chem');
    expect(res.svg).toContain('ad-chem-molecule');
    expect(res.svg).toContain('ad-chem-reaction-arrow');
    expect(res.svg).toContain('ad-chem-electron-arrow');
    expect(res.svg).toContain('Aspirin');
    expect(res.svg).toContain('Salicylic Acid');
  });

  it('renders Biology bilayer, DNA helix, pathway nodes, and activate/inhibit edges', async () => {
    const res = await renderAd(`
      domain bio
      bilayer(from=[40, 70], to=[260, 70], spacing=16)
      dna(x=300, y=70, length=240, turns=3)
      pathwayNode("r1", "Receptor", shape="receptor", x=120, y=220)
      pathwayNode("e1", "Kinase", shape="enzyme", x=300, y=220)
      pathwayNode("m1", "ATP", shape="metabolite", x=480, y=220)
      pathwayEdge("r1", "e1", type="activate", label="stimulate")
      pathwayEdge("m1", "e1", type="inhibit", bend=-0.3)
    `);

    expect(res.domain).toBe('bio');
    expect(res.svg).toContain('ad-bio-bilayer');
    expect(res.svg).toContain('ad-bio-dna');
    expect(res.svg).toContain('ad-bio-receptor');
    expect(res.svg).toContain('ad-bio-enzyme');
    expect(res.svg).toContain('ad-bio-metabolite');
    expect(res.svg).toContain('ad-bio-activate');
    expect(res.svg).toContain('ad-bio-inhibit');
  });

  it('renders Software Engineering nodes and weighted edges via elkjs async and sync fallback', async () => {
    const script = `
      domain arch
      direction RIGHT
      node("cli", "Client", type="client")
      node("api", "API", type="service")
      node("cache", "Redis", type="cache")
      node("mq", "Kafka", type="queue")
      node("db", "Postgres", type="db")
      edge("cli", "api", weight=3, label="HTTPS")
      edge("api", "cache", weight=1, style="dashed")
      edge("api", "mq", weight=2, label="Event")
      edge("mq", "db", weight=2)
    `;

    const asyncRes = await renderAd(script);
    expect(asyncRes.domain).toBe('arch');
    expect(asyncRes.svg).toContain('ad-arch-client');
    expect(asyncRes.svg).toContain('ad-arch-service');
    expect(asyncRes.svg).toContain('ad-arch-cache');
    expect(asyncRes.svg).toContain('ad-arch-queue');
    expect(asyncRes.svg).toContain('ad-arch-db');
    expect(asyncRes.svg).toContain('HTTPS');

    const syncRes = renderAdSync(script);
    expect(syncRes.svg).toContain('ad-arch-graph');
    expect(syncRes.svg).toContain('Postgres');
  });

  it('renders Data Visualization charts, heatmaps, comparisons, perspective, and texture spheres', async () => {
    const barRes = await renderAd(`
      domain data
      series("A", [10, 20, 30])
      series("B", [15, 25, 18])
      barChart(categories=["Q1", "Q2", "Q3"], title="Sales")
    `);
    expect(barRes.domain).toBe('data');
    expect(barRes.svg).toContain('ad-data-barchart');
    expect(barRes.svg).toContain('Sales');

    const hmRes = await renderAd(`
      domain data
      heatmap(matrix=[[1, 0.5], [0.5, 1]], rows=["X", "Y"], cols=["X", "Y"], title="Corr")
    `);
    expect(hmRes.svg).toContain('ad-data-heatmap');
    expect(hmRes.svg).toContain('Corr');

    const extraRes = await renderAd(`
      domain data
      series("Rev", [12, 18, 25])
      stackedArea(x=[1, 2, 3], title="Growth")
      flowSteps(["Load", "Clean", "Model"])
      compareCards(leftTitle="SVG", rightTitle="Canvas", leftBullets=["+ Crisp"], rightBullets=["+ Fast"])
      perspective(label="VP")
      textureSphere(label="Sphere")
    `);
    expect(extraRes.svg).toContain('ad-data-linechart');
    expect(extraRes.svg).toContain('ad-data-flowsteps');
    expect(extraRes.svg).toContain('ad-data-compare');
    expect(extraRes.svg).toContain('ad-data-perspective');
    expect(extraRes.svg).toContain('ad-data-texturesphere');

    const chartRes = await renderAd(`
      domain data
      slice("Desktop", 52)
      slice("Mobile", 33)
      slice("Tablet", 15)
      pieChart(title="Traffic", donut=true)
      bubble(1, 20, 10, "A")
      bubble(3, 50, 24, "B")
      bubblePlot(title="Bubble Matrix", xLabel="Cost", yLabel="Impact")
    `);
    expect(chartRes.svg).toContain('ad-data-piechart');
    expect(chartRes.svg).toContain('ad-data-bubbleplot');
    expect(chartRes.svg).toContain('Desktop');
    expect(chartRes.svg).toContain('Bubble Matrix');
  });

  it('renders Geological strata, faults, Earth interior layers, 3D blocks, and contour maps', async () => {
    const strataRes = await renderAd(`
      domain geo
      layer("Alluvium", lithology="alluvium", thickness=1)
      layer("Sandstone", lithology="sandstone", thickness=1.5)
      layer("Limestone", lithology="limestone", thickness=1.5)
      strata(foldAmplitude=14, title="Folded Strata")
    `);
    expect(strataRes.domain).toBe('geo');
    expect(strataRes.svg).toContain('ad-geo-strata');
    expect(strataRes.svg).toContain('<pattern');
    expect(strataRes.svg).toContain('Folded Strata');

    const geoFeatures = await renderAd(`
      domain geo
      fault(type="normal", label="Normal Fault")
      earthLayers(title="Earth")
      geoBlock(layers=[["Shale","shale",1],["Granite","granite",1.5]], intrusion=true)
      contourMap(rings=5, interval=50, base=100)
    `);
    expect(geoFeatures.svg).toContain('ad-geo-fault');
    expect(geoFeatures.svg).toContain('ad-geo-earth-layers');
    expect(geoFeatures.svg).toContain('ad-geo-block');
    expect(geoFeatures.svg).toContain('ad-geo-contours');
  });

  it('renders Biology anatomical and botanical systems (heart, respiratory, digestive, brain, reproductive, skeletal, muscular, lymphatic, plant)', async () => {
    const heartRes = await renderAd(`domain bio\nheart(title="Heart")`);
    expect(heartRes.svg).toContain('ad-bio-heart');
    expect(heartRes.svg).toContain('Left ventricle');

    const respRes = await renderAd(`domain bio\nrespiratory(title="Lungs")`);
    expect(respRes.svg).toContain('ad-bio-respiratory');
    expect(respRes.svg).toContain('Trachea');

    const digRes = await renderAd(`domain bio\ndigestive()`);
    expect(digRes.svg).toContain('ad-bio-digestive');
    expect(digRes.svg).toContain('Stomach');

    const brainRes = await renderAd(`domain bio\nbrain()`);
    expect(brainRes.svg).toContain('ad-bio-brain');
    expect(brainRes.svg).toContain('Cerebellum');

    const femRes = await renderAd(`domain bio\nreproductive(type="female")`);
    expect(femRes.svg).toContain('ad-bio-reproductive ad-bio-female');
    expect(femRes.svg).toContain('Ovary');

    const maleRes = await renderAd(`domain bio\nreproductive(type="male")`);
    expect(maleRes.svg).toContain('ad-bio-reproductive ad-bio-male');
    expect(maleRes.svg).toContain('Prostate');

    const skelRes = await renderAd(`domain bio\nskeletal()`);
    expect(skelRes.svg).toContain('ad-bio-skeletal');
    expect(skelRes.svg).toContain('Cranium');

    const muscRes = await renderAd(`domain bio\nmuscular()`);
    expect(muscRes.svg).toContain('ad-bio-muscular');
    expect(muscRes.svg).toContain('Biceps');

    const lymphRes = await renderAd(`domain bio\nlymphatic()`);
    expect(lymphRes.svg).toContain('ad-bio-lymphatic');
    expect(lymphRes.svg).toContain('Spleen');

    const cellRes = await renderAd(`domain bio\nplant(type="cell")`);
    expect(cellRes.svg).toContain('ad-bio-plant-cell');
    expect(cellRes.svg).toContain('Chloroplast');

    const flowerRes = await renderAd(`domain bio\nplant(type="flower")`);
    expect(flowerRes.svg).toContain('ad-bio-plant-flower');
    expect(flowerRes.svg).toContain('Anther');

    const photoRes = await renderAd(`domain bio\nplant(type="photosynthesis")`);
    expect(photoRes.svg).toContain('ad-bio-plant-photosynthesis');
    expect(photoRes.svg).toContain('Chloroplast');
  });

  it('renders Physics semiconductors, circuits, pendulum, Chemistry orbitals/profiles, and Math venn/numberLine/conics', async () => {
    const semiRes = await renderAd(`
      domain semiconductors
      battery([40, 120], [150, 120], voltage="5 V")
      inductor([160, 120], [280, 120], core=true, label="L")
      diode([290, 120], [400, 120], type="led", label="LED")
      transistor(180, 250, type="npn", label="Q1")
      logicGate(420, 250, type="NAND", inputs=["A", "B"], output="Y")
      pendulum(540, 44, angle=25, label="m")
    `);
    expect(semiRes.domain).toBe('physics');
    expect(semiRes.svg).toContain('ad-physics-battery');
    expect(semiRes.svg).toContain('ad-physics-inductor');
    expect(semiRes.svg).toContain('ad-physics-diode');
    expect(semiRes.svg).toContain('ad-physics-transistor');
    expect(semiRes.svg).toContain('ad-physics-gate');
    expect(semiRes.svg).toContain('ad-physics-pendulum');

    const chemRes = await renderAd(`
      domain chem
      orbital(120, 120, type="p", label="2p")
      energyDiagram(type="exothermic", catalyst=true, title="Activation")
    `);
    expect(chemRes.svg).toContain('ad-chem-orbital');
    expect(chemRes.svg).toContain('ad-chem-energy');

    const titrRes = await renderAd(`domain chem\ntitrationCurve(eqVolume=25, eqPh=7)`);
    expect(titrRes.svg).toContain('ad-chem-titration');

    const mathRes = await renderAd(`
      domain math
      venn(sets=3, labels=["P", "C", "M"], intersection="PCM")
    `);
    expect(mathRes.svg).toContain('ad-math-venn');

    const nlRes = await renderAd(`domain math\nnumberLine(min=-4, max=4, closed=[-2], open=[3], highlight=[-2, 3])`);
    expect(nlRes.svg).toContain('ad-math-numberline');

    const conicRes = await renderAd(`domain math\nconic(type="hyperbola", title="Hyperbola")`);
    expect(conicRes.svg).toContain('ad-math-conic');
  });
});
