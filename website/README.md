# PNR Homes · The Lumina

This is the PNR Homes application. The residence tour, floor-plan explorer, home comparison, space planner and viewing shortlist share one React root. The original PNR exterior film is available through **Watch film**.

## Run locally

Use a recent Node.js installation and Bun for the checked-in lockfile. This branch was checked with Node 24 and Bun 1.5.

```sh
bun install --frozen-lockfile
npm run dev
```

The development server uses port 3000. For a production preview, run the commands below and open [the local preview](http://127.0.0.1:4174/).

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4174
```

To serve a prebuilt copy, use the contents of `dist/` as the HTTP origin root. For example, run `python -m http.server 4174 --bind 127.0.0.1 --directory dist`. The app uses absolute asset paths. Opening the HTML file directly bypasses the HTTP loader required for the 3D assets.

## Review the tour

1. Hover the tower illustration or tap a storey. **Explore in 3D** opens the orbitable tower.
2. Choose a floor on the model or use the floor menu. On levels 1 and 12, letters open individual apartments and numbers open shared spaces. The selector also lists the individual unit sheets.
3. Drag to orbit, pinch or scroll to zoom, or use the camera buttons. With the canvas focused, left and right arrows rotate, plus and minus zoom, and Home resets the view.
4. Choose a marker or use **Rooms**. Inside a room, drag to look around or step between rooms with the arrows. Escape or the close button returns to the selected plan.
5. **Facilities** connects each card to its level. **Floor plans** retains the original drawing tools, and **More** leads to the residence list, comparison, space planner and building details.
6. **Plan a viewing** prepares a local text file. PNR must confirm availability separately. No customer information is submitted to a server.

See [the design and drawing audit](docs/residence.md) for provenance, conflicting labels, display assumptions, release considerations and the test procedure.
