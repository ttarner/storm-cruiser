# Storm Cruiser

Drive a cabin cruiser across a real-time 3D ocean, through calm dawns, gales and thunderstorms, around islands you can beach on. It runs in the browser with WebGPU and three.js.

**Play: https://ttarner.github.io/storm-cruiser/**

You need a browser with WebGPU: a current version of Chrome, Edge or Safari.

## Controls

| Action | Keyboard | Touch or mouse |
| --- | --- | --- |
| Drive and steer | W A S D or arrow keys | Drag the round helm |
| Rotate, tilt | Q E, R F | Drag the view |
| Zoom | + and − | Pinch, scroll or the buttons |
| Next camera | C | Camera buttons, top right |
| Reset the view | X | Frame button, bottom right |
| Switch art style | V | Brush button |
| Enlarge the chart | M | Tap the chart |
| Pause | P | Pause button |
| Hide the interface | H | Settings, Look |

Weather, art style and graphics quality are in the settings panel, top right. If it runs slowly, pick a lower quality under Graphics.

## Run it locally

Everything is in `index.html`; there is nothing to build. Serve the folder and open http://localhost:8000:

```bash
python3 -m http.server
```

three.js and the typeface load from public CDNs, so you need to be online.
