# Rendering and navigation

- Section links more than two and a half screens away jump directly to their
  destination. Nearby links use a brief eased scroll. The wheel follows the
  existing native-position engine with a tighter response curve.
- Page colors change at chapter boundaries. The pointer and scroll color
  movement lives in the veil and shader uniforms. Heading distortion and the
  scroll pulse write CSS variables only on the visible headings and the four
  layers that render the pulse.
- Signal Descent reserves its space up front. Shader compilation and asset
  requests start as the scene approaches, and the framebuffer is resized only
  when its dimensions change. The fixed Ether layer skips covered frames
  behind the pinned scenes. Channel rooms pause the scene behind them.
- Reduced motion uses stable CSS palette changes, direct navigation, and a
  still frame for Signal Descent. The boot splash is about one third of a
  second on desktop and is skipped on touch devices.
