# SODIUM

Saltrick Pajon's software engineer portfolio, built as one layered shell.

The page is a single viewport. A drifting code wall sits behind a curved project wheel, a procedural drawing, an editor, a terminal, a split-key matrix, and a status bar.

The name and the role are real. Project, stack, biography, contact, and count entries are unfilled placeholders until they are added. The site does not invent employers, clients, metrics, or GitHub stats. Telemetry on the page is live shell state: frame time, pointer, wheel angle, and draw progress.

## Run

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Controls

- `enter` opens the shell
- `j` and `k`, drag, or scroll move the project wheel
- `1`–`4` switch buffers: about, work, stack, contact
- `/` focuses the terminal
- `:` opens the command line
- `x` toggles the layer inspector
- `:theme` opens the colorscheme picker

Themes: `ink`, `phosphor`, `amber`, `blueprint`, `vellum`.

Terminal commands: `help`, `whoami`, `ls`, `about`, `work`, `stack`, `contact`, `open`, `theme`, `xray`, `layers`, `history`, `clear`.

Motion quiets itself when the system asks for reduced motion.
