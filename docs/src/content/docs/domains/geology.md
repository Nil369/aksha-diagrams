---
title: Geology & Earth Sciences Domain
description: Stratigraphic rock cross-sections, USGS lithology patterns, faults, Earth interior wedges, 3D block diagrams, and topographic contour maps.
---

Use `domain geo` inside ```` ```ad ```` fences or `domain: 'geo'` in `AkshaDiagram`.

## Stratigraphic Cross-Sections (`strata`)

Supports authentic SVG `<pattern>` lithologies (`sandstone`, `limestone`, `shale`, `conglomerate`, `granite`, `basalt`, `coal`, `alluvium`), tectonic folding (`foldAmplitude`, `foldFrequency`), and dip angles (`dip`).

````markdown {1, 9} title="folded-strata.md"
```ad center width="88%" caption="Fig 1: Folded Sedimentary Strata"
domain geo
size 620 320
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Sandstone", lithology="sandstone", thickness=1.3)
layer("Limestone", lithology="limestone", thickness=1.4)
layer("Shale", lithology="shale", thickness=1.2)
layer("Conglomerate", lithology="conglomerate", thickness=1.2)
strata(foldAmplitude=16, foldFrequency=1.8, title="Folded Anticline & Syncline")
```
````

## Geological Faults (`fault`)

Render `normal`, `reverse`, or `strike-slip` faults with displaced hanging wall / footwall strata and slip direction arrows:

````markdown {1, 4} title="normal-fault.md"
```ad right width="48%" caption="Fig 2: Normal vs Reverse Faulting"
domain geo
size 540 320
fault(type="normal", throw=28, label="Normal Fault")
```
````

## Earth Interior Cross-Section (`earthLayers`)

Renders a cutaway wedge of Earth's Crust, Upper Mantle, Lower Mantle, Outer Core, and Inner Core with callout leaders:

````markdown {1, 4} title="earth-interior.md"
```ad center width="78%" caption="Fig 3: Earth's Interior Layers"
domain geo
size 580 340
earthLayers(title="Earth Cross-Section")
```
````

## 3D Block Diagrams (`geoBlock`) & Topographic Contours (`contourMap`)

````markdown {8, 15} title="block-and-contours.md"
```ad center width="85%" caption="Fig 4: 3D Block Diagram with Igneous Intrusion"
domain geo
size 600 320
layer("Alluvium", lithology="alluvium", thickness=0.9)
layer("Limestone", lithology="limestone", thickness=1.3)
layer("Sandstone", lithology="sandstone", thickness=1.4)
layer("Basalt", lithology="basalt", thickness=1.2)
geoBlock(intrusion=true, title="Igneous Pluton Intrusion")
```

```ad center width="75%" caption="Fig 5: Topographic Elevation Contour Map"
domain geo
size 540 320
contourMap(rings=6, interval=50, base=100, title="Elevation Contours (m)")
```
````
