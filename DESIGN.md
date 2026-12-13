---
name: Keith’s playable site
description: A camera links three places to Keith’s essays, photographs and letters.
colors:
  primary: "#aa301d"
  paper: "#f3eee1"
  ink: "#211d19"
  light: "#fff9ed"
  shutter: "#fffaf0"
typography:
  display:
    fontFamily: "arno-pro, Georgia, serif"
    fontSize: "clamp(46px, min(6.35vw, 10cqh), 104px)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.04em"
  body:
    fontFamily: "arno-pro, Georgia, serif"
    fontSize: "19px"
    lineHeight: 1.27
    fontWeight: 400
  prompt:
    fontFamily: "arno-pro-small-text, Georgia, serif"
    fontSize: "clamp(18px, 1.62vw, 28px)"
    lineHeight: 1.12
    letterSpacing: "-0.017em"
  label:
    fontFamily: "panoptica-pixel, Courier New, monospace"
    fontSize: "13px"
    lineHeight: 1.42
    fontWeight: 400
  caption:
    fontFamily: "KM, cursive"
    fontSize: "clamp(20px, 2vw, 26px)"
    lineHeight: 1.2
    letterSpacing: "-0.033em"
rounded:
  circle: "50%"
  tools: "6px"
spacing:
  margin: "clamp(22px, 3.35vw, 65px)"
  gap: "10px"
  paper: "17px 30px 23px"
components:
  paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "{spacing.paper}"
    typography: "{typography.body}"
  assignment:
    textColor: "{colors.light}"
    typography: "{typography.prompt}"
  shutter:
    backgroundColor: "{colors.shutter}"
    rounded: "{rounded.circle}"
    size: "46px"
  story:
    textColor: "{colors.primary}"
  navigation:
    typography: "{typography.label}"
    textColor: "{colors.ink}"
---
# Keith’s playable site

## Overview

**Creative North Star: "The film roll"**

The desert traveller, the car on the coast and the record player each give the eye somewhere to settle. The light changes from place to place. Keith’s lettering and the camera stay familiar.

A photograph brings the visitor back to paper. A handwritten caption names the place, and a red link leads to something Keith made.

**Key Characteristics:**
- A clear subject against warm light.
- Controls at the edges of the frame.
- Grain on the scene and the paper.

## Colors

### Primary

Vermilion marks discoveries in the guide and links to Keith’s work.

### Neutral

Warm white sits over the scene. Dark ink sits on cream paper. A slightly lighter white distinguishes the shutter.

## Typography

Arno Pro sets the scene title and reading text. Arno Pro Small Text carries italic prompts and excerpts. Panoptica Pixel labels the controls. The handwritten face is Nothing You Could Do, loaded as KM.

**The Caption Rule.** Set the place name in handwriting just below the print and tilt it slightly anticlockwise.

## Layout

The wordmark sits at the top left. The scene title sits above the controls at the lower left. On phones it moves below the wordmark so both thumbs have room to move. The guide and film roll sit in the centre with maximum widths of 480px and 658px respectively.

## Elevation & Depth

A vignette protects the lettering. The guide and film roll cast soft shadows. The view behind them darkens and blurs.

## Shapes

Square paper edges and fine horizontal rules frame the photograph. The shutter and thumb control are circular.

## Components

The title fades as the visitor starts moving. The prompt arrow shifts right on hover. The camera replaces the navigation with framing marks and a dark translucent strip of controls. Keyboard focus adds an outline in the text colour.

## Do's and Don'ts

- **Do** check lettering over both the sun and the lamps.
- **Do** keep the full photograph visible in the film roll.
- **Don't** put game controls into a saved photograph.
