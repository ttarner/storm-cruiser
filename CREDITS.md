# Credits

What Storm Cruiser is made with, and by whom. The licence texts are in [licences](licences/) and have to go along with every copy of the game.

The game's own code, models, textures, sounds, icons and words are under the [MIT licence](LICENSE). That includes **Storm Log**, the typeface for names and numbers, drawn by `tools/letters.py`. No picture, model or sound file comes from anywhere else.

## In the game

| What | Used for | By | Licence |
| --- | --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) r187, with its OrbitControls, RoundedBoxGeometry, BufferGeometryUtils and BloomNode | Drawing. Loaded from the jsDelivr CDN, inside the package in the apps | three.js authors | [MIT](licences/three.js-MIT.txt) |
| [Capacitor](https://github.com/ionic-team/capacitor) 9 | The window around the game in the apps for Android and iOS, not on the website | Drifty Co. | [MIT](licences/Capacitor-MIT.txt) |
| [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX) noise, a part of three.js | Grain and stains on the boats | MaterialX authors, Academy Software Foundation | [Apache 2.0](licences/MaterialX-Apache-2.0.txt) |
| [Open Shading Language](https://github.com/AcademySoftwareFoundation/OpenShadingLanguage) noise, which MaterialX took over | The same | Sony Pictures Imageworks and others | [BSD, 3 clauses](licences/Open-Shading-Language-BSD.txt) |
| [Alegreya Sans](https://github.com/huertatipografica/Alegreya-Sans) 2.004, regular, bold and italic | Every sentence | Juan Pablo del Peral, Huerta Tipográfica | [SIL Open Font License 1.1](licences/Alegreya-Sans-OFL.txt), no reserved name |
| [FFT-Ocean](https://github.com/gasgiant/FFT-Ocean): `spreadNorm` and the spread of the wind sea in `index.html` | How waves spread round the wind | Ivan Pensionerov | [MIT](licences/FFT-Ocean-MIT.txt) |
| [Hash without Sine](https://www.shadertoy.com/view/4djSRW): `h2`, `h22` in `index.html`, `fxHash` in `game/fleet.js` | Chance in the shaders | David Hoskins | [MIT](licences/Hash-without-Sine-MIT.txt), see below |
| [Mulberry32](https://gist.github.com/tommyettinger/46a874533244883189143505d203312c): `makeRnd` in `game/run.js`, and in `index.html` and `game/synth.js` | Chance in the rules and the sound | Tommy Ettinger | Public domain |
| [PCG3D](https://www.jcgt.org/published/0009/03/02/): `pcg3`, `h3` in `index.html` | Chance in the waves, clouds and foam | Mark Jarzynski, Marc Olano | Published method, no licence for the code found |

Alegreya Sans was changed: only the characters the game uses are left, and its figures are all of one height (`tools/fonts/make.py`). It stays under its own licence, not under ours.

## Only in the tools

Not part of the game and not copied here.

| What | Used for | Licence |
| --- | --- | --- |
| [three](https://www.npmjs.com/package/three), the same as above | The tests, without the CDN | MIT |
| [Playwright](https://github.com/microsoft/playwright) | Opening the page in a browser | Apache 2.0 |
| [fontTools](https://github.com/fonttools/fonttools), [Brotli](https://github.com/google/brotli) | Building the typefaces | MIT |
| [Shapely](https://github.com/shapely/shapely) | The pen of the letters and icons | BSD, 3 clauses |
| [svgelements](https://github.com/meerk40t/svgelements) | Reading paths | MIT |

## Checked

31 December 2026, against the files and the licence texts at their source. Two are open:

- The page of Hash without Sine could not be opened. MIT and the copyright line are taken from other projects that carry its notice. One other copy names CC BY-SA instead. Look at the first lines of the shader itself.
- PCG3D: the code comes with the paper, without a licence that could be found.

If either turns out wrong, the few lines can be replaced.

Something new goes into this list, with its licence text, in the same change that brings it in.
