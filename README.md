# Starhop

Fly a little astronaut through the gaps above a moonlit mountain range.
Each pair of pipes you fully clear earns one point. Hitting a pipe or the ground ends your run.

## Play on Windows

1. Right-click the ZIP in File Explorer, choose **Extract All**, then click **Extract**.
2. Open the folder containing `index.html`. Double-click it to play in your browser.
3. Press **Space** to launch. Press again each time you need a boost. Holding the key gives just one boost.

You can play offline. No terminal, packages, account or server are needed.

| Control | Action |
| --- | --- |
| Space, Up Arrow, click or tap | Launch, boost, resume or retry |
| P or the pause button | Pause |
| M or the speaker button | Toggle sound |
| F or the corners button | Toggle full screen in supported browsers |

Switching to another tab pauses the game. Your high score and sound preference are saved when the browser allows local storage. A different browser or file location can have a different record.

## Start editing in VS Code

1. Select **File > Open Folder** and choose the extracted folder that contains `index.html`.
2. Open `game.js`. Find `rules` near the top.
3. Change `gap: 142` to `gap: 165` to make the openings wider.
4. Press **Ctrl+S** to save. Return to the game and press **Ctrl+R** to see your change.
5. Try adjusting one number at a time. Refreshing starts a new run.

| File | What to edit |
| --- | --- |
| `index.html` | Screen layout, controls and instructions |
| `style.css` | Button colors, positions, mobile sizing and idle animation |
| `game.js` | Flight, obstacles, collision, score, sound and input |
| `art.js` | Stars, planets, mountains and pixel lettering |
| `art/astronaut.svg` | Player artwork on the title screen and in flight |
| `art/starhop.svg` | Title artwork |

## How the game works

The player stays at one horizontal position. Pipes move left. Each boost sets an upward speed and gravity brings the astronaut down. The browser calls `frame()` to redraw the scene. Inside it, `update()` advances physics in small steps of 1/240 second. The sky is drawn once and reused until the window changes size.

- Raise `boost` for a higher jump or `gravity` for a quicker fall.
- Lower `speed` to give yourself more time. Keep `spacing` larger than `pipeWidth`.
- The astronaut is 34 by 30 game pixels. A smaller circular hit area leaves room around the boots and jetpack.
- To use your own artwork, replace `art/astronaut.svg` with an SVG of similar proportions and a transparent background. For a PNG, change both references to the file in `index.html`. The drawing code uses the same image as the title screen.

## Quick check after editing

Start a run, pause and resume, then clear a gap. Check that the score increases once. Hit a pipe, retry and make sure the score resets and the record remains. Resize the window and check the controls again.
