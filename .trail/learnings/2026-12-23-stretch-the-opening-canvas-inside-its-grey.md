---
title: Stretch the opening canvas inside its grid tracks in WebKit
author: Grey
date: 2026-12-23
branch: main
id: l-0930cea6
scope: repo
status: active
src: agent
touches:
  - showcase.css
  - showcase.js
---

## Decided
Keep the responsive canvas in the grid, stretch it with automatic height, and give it a small negative bottom margin where the control fade covers the edge. The CSS height is also the drawing buffer input. A wrong canvas height hid the laptop behind the controls even though all controls passed hit tests.

## Tried and ruled out
WebKit computed a percentage height against the entire opening. On a 390 × 844 viewport the canvas measured 888 pixels instead of 588. Absolute positioning with automatic height appeared to work during live style changes but used the canvas's intrinsic aspect ratio on a fresh load. Only the in-flow grid version passed fresh loads and rotations in both engines.

## Watch out
In the code: showcase.css lays out .boot__stage and showcase.js sizes the buffer in sizeStage. On a fresh page in both WebKit and Chromium compare the canvas bottom with .boot__deck's top plus 44 CSS pixels. In short landscape windows the canvas should reach the bottom of the left column.
