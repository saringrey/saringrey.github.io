# Scroll and motion

Serve the repository root with a static HTTP server. The page has no build step.

## Input and layout

- The opening holds the name for 1.2 seconds, then uses a 0.85 second arrival and 1.25 second flights. The six featured stops follow home in the order of `FRONT` in `worlds.js`. The project list also works with arrow keys, Enter and Escape.
- A quick vertical flick on the opening canvas changes stops. Horizontal strokes turn or tear the artwork. After entry, the page uses native scrolling.
- Under the picture there is one line about what is on screen, an indicator, All projects and Enter. Each stop runs through its own options, five seconds each (`DWELL` and `advance` in `showcase.js`, `kit` in `worlds.js`). The indicator names the current option; pressing it, or keys 1 to 9, skips ahead. The cycle waits during a drag, under a resting pointer, on keyboard focus and behind All projects. It makes no sound of its own outside the music stops. The microphone and camera options wait for a press.
- Photo, camera, save, clip and the terminal are at the foot of All projects.
- The text about sarin shows whole on large windows. Up to 1150px wide or 760px high it shows one line at a time, turning with the objects on home. The query is in `showcase.css` and in `single` in `showcase.js`; keep them the same.
- Some iPhone browsers float their bar over the page without reporting an inset. `clearBar` in `showcase.js` spots them by the page's height and adds `is-under`, which keeps the controls above the bar.
- At widths up to 860 CSS pixels or when any pointer is coarse, the six Artifacts links contain inline thumbnails. Keep the media query in `styles.css` and `compactLayout` in `main.js` aligned. A trackpad can coexist with touch. A wide desktop with a mouse keeps its floating preview.
- Each row has one anchor and a decorative image with fixed dimensions. Activation updates the fragment and transfers focus to the case. Narrow windows stack each image and description. Above 740 CSS pixels the case columns sit side by side.
- Horizontal drags turn specimens and smear images. A sideways swipe in the screenshot viewer changes frames. Vertical panning and pinch zoom remain native. The terminal listens to visual viewport changes only while open so the input stays above the software keyboard.

## Motion preference

`main.js` combines the operating system's reduced motion preference with the manual choice in `localStorage['portfolio.motion']`. System reduction takes precedence. The footer button sends `portfolio:motion-toggle` and remembers a manual pause across page loads.

Read `document.documentElement.dataset.motion` at startup. Its values are `full` and `reduced`. Listen for `portfolio:motion` on `window` and read `event.detail.reduced` when it changes. The opening jumps directly between stops in reduced mode, and options change only on a press. The interlude becomes normal text, Signal Descent shows its transcript, and the specimens render on demand. Audio still requires a user gesture.

## Regression checks

1. Try the opening at 320 × 568, 390 × 844 and 568 × 246. Rotate mid-project and check the current stop, indicator, All projects and Enter.
   In phone and iPad layouts with controls below the art, check that the canvas ends 44 CSS pixels below the top of the controls' fade in both WebKit and Chromium.
2. At 768 × 1024, 1024 × 768 and in a narrow split window, switch between touch, a pointer and the keyboard. Check both the clock and sound control. Tap a thumbnail, title or arrow and confirm the same case receives focus.
3. Scroll over an image, then drag it sideways. Pinch in the viewer. Try the terminal with a reduced viewport height and both embedded apps in landscape.
4. Reach the footer with motion on. Test both motion states and reload. The clip on `.tx` keeps projected words from intercepting controls in later chapters.
5. Check native links and counters with JavaScript disabled, posters without WebGL, and hover previews with a desktop mouse.
