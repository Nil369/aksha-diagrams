---
title: Software Architecture Domain
description: Automated layered layout powered by elkjs with weighted edges and distinct infrastructure shapes.
---

Use `domain arch` to render microservice topologies, data pipelines, and system diagrams without manual coordinate math.

## Example: Event-Driven Pipeline

````markdown {1} title="architecture.md"
```ad center width="92%" theme="blueprint" caption="Fig 5: Microservice Architecture"
domain arch
direction RIGHT
size 680 280
node("web", "Web App", type="client", sublabel="React + MD")
node("gw", "API Gateway", type="service", sublabel="Auth & Rate Limit")
node("redis", "Redis Cache", type="cache", sublabel="TTL 60s")
node("mq", "Kafka Queue", type="queue", sublabel="events.diagram")
node("pg", "PostgreSQL", type="db", sublabel="Primary Store")
edge("web", "gw", weight=2, label="HTTPS")
edge("gw", "redis", weight=1, label="Lookup", style="dashed")
edge("gw", "mq", weight=3, label="Publish")
edge("mq", "pg", weight=2, label="Persist")
```
````

## Primitives Reference

### `direction`
Sets ELK layered flow direction: `RIGHT` (default), `DOWN`, `LEFT`, or `UP`.

### `node(id, label, opts?)`
Registers a node with a domain-specific vector shape:
- `type="service"` — rounded service card with left accent bar
- `type="db"` — 3D database cylinder
- `type="queue"` — partitioned message queue buffer
- `type="client"` — browser/device window with header controls
- `type="cache"` — hexagonal fast-memory badge
- Optional `sublabel`, `color`, `width`, `height`, or explicit `x`/`y` overrides

### `edge(from, to, opts?)`
Connects nodes with weighted stroke thickness (`1.5 + (weight - 1) * 1.1` px):
- `weight`: numeric thickness weight (default `1`)
- `label`: pill-backed centered edge label
- `style`: `"solid"` (default) or `"dashed"`
- `bidirectional`: `true | false`
- `color`: custom stroke color

## Async `elkjs` vs Synchronous Fallback

- **`renderAd()` / `diagram.render()` / `remark`**: Runs `elkjs` (`elk.algorithm: 'layered'`, `ORTHOGONAL` edge routing) asynchronously for full automatic layout.
- **`renderAdSync()` / `markdown-it`**: Uses a deterministic synchronous topological layered layout fallback so synchronous Markdown renderers still produce clean, non-overlapping architecture graphs.
