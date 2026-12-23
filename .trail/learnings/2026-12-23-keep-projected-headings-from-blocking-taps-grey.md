---
title: Keep projected headings from blocking taps far down the page
author: Grey
date: 2026-12-23
branch: mobile-ipad
id: l-586dca39
scope: repo
status: active
src: agent
touches:
  - styles.css
  - main.js
---

## Decided
Clip the projected content to the Transmission chapter with enough room for its moving type. In Chromium an offscreen word could still receive input at the footer after a long scroll. Constraining the enclosing chapter kept the effect and restored the buttons.

## Tried and ruled out
The footer was in the viewport, and its controls were enabled. Hit testing found a word from the split heading thousands of pixels above the pointer. Turning off word transforms also fixed the hit but removed part of the effect.

## Watch out
In the code: styles.css defines the clip on .tx and the depth of [data-frag]. main.js splits the heading into .wd spans. After changing perspective or clipping, scroll to the footer at 390 × 844 with motion on and check document.elementsFromPoint() at the centre of each button. Tap Pause motion and Resume motion without forcing the click.
