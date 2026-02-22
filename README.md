# CesiumJS + Resium Map Skeleton

Extensible map foundation built with CesiumJS + Resium, supporting inspection/fleet scenarios with layers, track replay, picking, and plugin-based tools.

## Tech Stack

- **Vite** + **React 18** + **TypeScript**
- **CesiumJS** + **Resium** for 3D globe rendering
- **Zustand** for state management
- **Tailwind CSS** for styling
- **React Router v6** for routing

## Quick Start

```bash
# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env
# Edit .env with your tokens:
# - VITE_CESIUM_ION_TOKEN: Cesium Ion access token
# - VITE_TIANDITU_TOKEN: Tianditu API token

# Start development server
pnpm dev

# Type check
pnpm typecheck

# Build for production
pnpm build
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_CESIUM_ION_TOKEN` | Cesium Ion access token for terrain/imagery | Optional |
| `VITE_TIANDITU_TOKEN` | Tianditu (天地图) API token | Required for Tianditu layers |

## Project Structure

```
src/
├── app/                    # Application bootstrap & routing
│   ├── bootstrap/          # createMapApp() factory
│   └── routes/             # Route definitions
├── core/map/               # Core map abstractions
│   ├── contracts/          # Interfaces: MapRuntime, LayerContract, PluginContract, EventContract
│   ├── runtime/            # CesiumRuntime implementation & React lifecycle hook
│   ├── services/           # LayerService, CameraService, PickService, TrackService, etc.
│   ├── store/              # Zustand mapStore
│   └── utils/              # DisposeBag, MapEventBus
├── adapters/cesium/        # Cesium-specific implementations
│   ├── layers/             # Imagery, Terrain, GeoJSON, 3DTiles controllers
│   └── datasource/         # GeoJSON & CZML data source adapters
├── plugins/                # Plugin system
│   ├── measure/            # Distance & area measurement
│   ├── draw/               # Point/polyline/polygon drawing
│   └── replay/             # Track replay wrapper
├── features/               # Business pages
│   ├── inspection/         # Inspection map page
│   └── fleet/              # Fleet map page
└── shared/                 # Shared types & components
    ├── types/              # geo.ts, map.ts
    └── components/         # MapShell container
```

## Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | Redirect | Redirects to `/inspection` |
| `/inspection` | InspectionMapPage | Tianditu satellite imagery |
| `/fleet` | FleetMapPage | Tianditu vector tiles |

## Development

### Adding a New Layer Type

See `docs/layer-guide.md`.

### Adding a New Plugin

See `docs/plugin-guide.md`.

### Architecture Overview

See `docs/architecture.md`.
