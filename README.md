# Christmas Card Maker

A small, no-build Christmas card experience made with HTML, CSS, and vanilla JavaScript. The home page is an original SVG-and-CSS winter scene; the editor is a Three.js 3D pop-up book. Three.js is pinned to version 0.170.0 and loaded from jsDelivr.

## Features

- Full-screen winter landing page with drifting clouds, falling snow, a glowing moon, an original sleigh-and-reindeer silhouette, layered mountains, and a pine forest.
- Subtle scroll parallax, a paper card reveal, and a decorated tree with blinking lights beside gift boxes.
- Responsive layout and reduced-motion support.
- Stage 1 pop-up card: click to open and close the cover; watch a tree, star, snowman, and gifts rise in sequence; tap the tree four times to light its 20 bulbs, glow the star, brighten the scene, and reveal your printed message. Closing resets the lights.
- The card editor keeps its four templates, message fields, background and text colour inputs, falling-snow toggle, and PNG download.

## Run with Live Server

1. Open this folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.
4. Select **Create your card** (or **Make it yours**) to open the editor at `card.html`.

The editor loads Three.js from jsDelivr, and both pages load their heading fonts from Google Fonts, so an internet connection is needed for those CDN resources. No package install, bundler, or build step is required.

## Try Stage 1

1. Open the card editor and change the recipient, greeting, message, sender, template, or colours.
2. Click **Click to open** or tap the book. Wait for the tree, star, snowman, and gifts to appear in order.
3. Tap or click the tree four times to light five bulbs per tap and reveal the message.
4. Click **Close card** to fold the cover shut and reset the lights.
5. Toggle falling snow and download a PNG of the current 3D view.

Stage 2 photo frames, zoom controls, and aurora are not included; they can be added after Stage 1 is confirmed working.
