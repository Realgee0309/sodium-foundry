# SODIUM

Jerald's software engineer portfolio, built as one layered shell.

The page is a single viewport. A drifting code wall sits behind a curved project wheel, a procedural drawing, an editor, a terminal, a split-key matrix, and a status bar.

The name and the role are real. The work wheel lists distkv, blastradius, wiretap, orbital-queue, and logmesh, each with its public repository. The stack lists technologies used in those projects. The contact link is the GitHub profile. Biography and email stay empty. Telemetry on the page is live shell state: frame time, pointer, wheel angle, and draw progress.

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

- the page opens on a short 3D desk; `skip`, `enter`, or Esc continues to the existing intro, and `enter` then opens the shell
- `enter` opens the shell
- `j` and `k`, drag, or scroll move the project wheel
- `open distkv` or `open 1` selects a project; the project name also works on its own
- `1`–`4` switch buffers: about, work, stack, contact
- `/` focuses the terminal
- `:` opens the command line
- `x` toggles the exploded layer view
- click the drawing, or focus it and press enter, to run that slot's interaction
- double-click the drawing or a wheel card, focus a wheel card and press enter, use `zoom`, or the zoom control to open the project architecture; Esc or `back` returns
- `rewind` or the rewind control scrubs recent interactions, then returns to the live state
- `sketch`, the sketch control, or `s` toggles a pencil-and-paper view with handwritten project notes
- `demo` opens the logmesh viewer
- `:theme` opens the colorscheme picker
- `m` toggles sound when the terminal is not focused

Themes: `ink`, `phosphor`, `amber`, `blueprint`, `vellum`.

Terminal commands: `help`, `whoami`, `ls`, `about`, `work`, `stack`, `contact`, `open`, `theme`, `xray`, `sound`, `layers`, `interact`, `put`, `get`, `del`, `cluster`, `kill`, `restore`, `send`, `latency`, `drop`, `stats`, `replay`, `demo`, `zoom`, `back`, `rewind`, `sketch`, `history`, `clear`.

Theme changes spread from the click, or from the center when chosen from the keyboard or terminal. The wheel carries momentum and snaps into place. Reduced motion skips the desk fly-in, the liquid theme reveal, and the replay timing.

`put`, `get`, `del`, `cluster`, `kill`, and `restore` drive a simulated distkv cluster with sample data. `send`, `latency`, `drop`, `stats`, and `replay` drive a simulated wiretap. Those readouts are labeled as simulations, not measurements of the projects.

The logmesh viewer opens on demand. `src/demo-config.js` is the switch for a hosted URL. While that URL is empty, the page frames the built logmesh app in `public/logmesh`, including its 50,000-line sample. The viewer loads only when the demo opens.

Sound starts muted. `sound`, `sound on`, and `sound off` control the synthesizer. Each project slot draws its own wireframe, and the drawing morphs when the wheel moves.

Motion quiets itself when the system asks for reduced motion.
