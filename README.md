# Material qBit

A modern, minimalist **Material Design 3 (Material You)** drop-in Alternative WebUI for **qBittorrent 4.x & 5.x**.

> **Note:** This is an **AI-assisted project**, designed and built collaboratively with AI tooling.

---

## Screenshots

### Dark Mode (Indigo Accent)
![Material qBit Dark Mode](docs/screenshots/main.png)

### Light Mode (Amber Accent)
![Material qBit Light Mode](docs/screenshots/main-light.png)

### Slide-Over Torrent Inspector
![Material qBit Torrent Inspector](docs/screenshots/detail.png)

---

## Highlights

- **Material Design 3 × Minimalist Precision**: Tonal surface hierarchy, smooth emphasized motion, pill controls, Dark & Light modes, and 6 live Material You accent seeds (`Indigo`, `Teal`, `Emerald`, `Violet`, `Amber`, `Rose`).
- **qBittorrent 4.x & 5.x API v2 Compatible**: Automatically detects `webapiVersion` and supports both `/torrents/stop|start` (v5+) and `/torrents/pause|resume` (v4.x), plus relative `./api/v2` URLs for subpath reverse proxies.
- **Dense Table & Material Card Views**: Compact/comfortable density, sortable columns, multi-select floating bulk action bar, right-click context menu, and global `.torrent` drag-and-drop.
- **Live Transfer Graph**: Real-time dual-area SVG throughput graph with hover inspection, DHT/peer counters, free disk space, and Alt Speed (Turtle mode) toggle.
- **Slide-over Torrent Inspector**: Overview + mini sparkline, interactive hierarchical **Files Tree** with per-file and per-folder priority controls, **Trackers** manager, and live **Peers** view.
- **Built-in Search, Categories & Tags, and Full Settings**:
  - Query & manage qBittorrent Search Plugins.
  - Manage categories/save paths & tags with counts and sizes.
  - Clean **Basic Settings** plus a searchable **Advanced Settings** view covering VPN interface binding, proxy, IP filter, speed scheduler, HTTPS/security, RSS, disk I/O, libtorrent tuning, and every server preference exposed by your qBittorrent version.
- **Command Palette (`⌘K` / `Ctrl+K`) & Keyboard Shortcuts**: Navigate, filter, switch themes, and jump to any torrent from the keyboard.
- **Interactive Demo Mode**: Preview the full interface locally with live simulated torrents without touching your real qBittorrent server.

---

## Use as qBittorrent Alternative WebUI (Drop-in)

### Option 1: Download a Release Zip
1. Download `material-qbit.zip` from the [Releases](https://github.com/aleixps/material-qbit/releases) page and extract it.
2. In qBittorrent → **Tools → Options → Web UI** (or Settings → Web UI):
   - Enable **Use alternative Web UI**.
   - Set **Files location** to the extracted `material-qbit` directory (the folder containing `public/index.html` and `version.txt`).
   - Save and refresh your browser.

### Option 2: Build from Source
```bash
pnpm install
pnpm build
```
Point qBittorrent's **Alternative Web UI → Files location** to the generated `dist/` directory (which contains `public/index.html` and `version.txt`).

---

## Local Development

### Preview in Interactive Demo Mode
```bash
pnpm dev
```
Open `http://localhost:5173` and click **Launch Interactive Demo Mode**.

### Develop against your live qBittorrent instance
```bash
VITE_QBIT_URL=http://192.168.1.10:8080 pnpm dev
```
Vite proxies `/api/*` directly to your qBittorrent server with cookie handling so there are no CORS issues.

---

## Disclaimer

This is an **AI-assisted project**. While it has been tested and built against the qBittorrent WebUI API v2 specification, please review settings changes (especially Advanced Settings and file deletion actions) carefully on production instances.
