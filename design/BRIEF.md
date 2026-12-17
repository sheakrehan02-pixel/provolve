# Provolve

Rehan requested distinct immersive pages, Blender, scroll effects, audience controls and instrumental music. I chose a split stage for direct access to the puzzle and a single, manually controllable object for Simplify It. A film, chapter sequence, continuous world or gallery would delay a first guess. A poster, live surface or rhythmic cut sequence would leave less space to compare a control with its result.

| Moment | Intended response | Interaction |
|---|---|---|
| Folded loop | Curiosity | Scrub a Blender sculpture by scrolling or using the range input |
| Circle | Recognition | The three folds disappear as the loop rotates |
| Sound waves | Experimentation | A reveal brings in the graph. At 180 degrees the sum goes flat |
| End | Return | Check the issue list or try the daily puzzle |
| Daily puzzle | Concentration | A sticky painting changes saturation with the closest guess |

The wave cancellation is the teaching payoff. Previewing both widths exposed title crowding and keypad obstruction. Looser tracking and header controls resolved those problems. No physical phone testing yet.

The Blender file uses frames 0 through 32. Render with transparent backgrounds and convert to numbered WebP files under docs/images/coil.

## Blender scene files

Open the files in design/scenes with Blender 5.3. The relative texture paths point to docs/whatif/img. Each interactive mystery uses a 36-frame establishing shot, graded and encoded at 20 fps. The live WebGL scene takes over after the shot or on input. The black hole opening is a visual interpretation. The interactive shader calculates gravitational lensing.

The Simplify It portal runs for 30 frames. On the puzzle page, the best guess determines which of 19 renders of the flower to display. The flower opens fully on a solve.

Additional textures were resized to WebP for local delivery.

- [Cloud map by Solar System Scope](https://commons.wikimedia.org/wiki/File:Solarsystemscope_texture_8k_earth_clouds.jpg), CC BY 4.0
- [Milky Way panorama by ESO and S. Brunier](https://commons.wikimedia.org/wiki/File:ESO_-_Milky_Way.jpg), CC BY 4.0
- [Attribution license](https://creativecommons.org/licenses/by/4.0/)

## Music

The optional player uses external [CC0](https://creativecommons.org/publicdomain/zero/1.0/) tracks. It starts silent and loads only the requested track.

- [Synthwave House Loop by Fupi](https://opengameart.org/content/synthwave-house-loop)
- [Ascend by Tricks & Traps](https://opengameart.org/content/free-rhythm-game-music-pack-1)
- [First Light Particles by Yoiyami](https://opengameart.org/node/182244)

### What If ground assets

The simulation loads local WebP derivatives of Poly Haven CC0 assets.
[Tree Small 02](https://polyhaven.com/a/tree_small_02) and [Shrub 02](https://polyhaven.com/a/shrub_02) were rendered with Blender Cycles as transparent views for instanced vegetation.
The surface maps use diffuse and OpenGL normals from [Sparse Grass](https://polyhaven.com/a/sparse_grass), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Rocky Terrain 02](https://polyhaven.com/a/rocky_terrain_02) and [Rocky Gravel](https://polyhaven.com/a/rocky_gravel). The rocky diffuse maps use normalized luminance for per-world tinting.
