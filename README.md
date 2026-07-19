# StrydeSync

Kinetic landing page for the StrydeSync footwear brand — sneakers, shoes, and motion-first design.

## Run locally

Open `index.html` in a modern browser, or serve the folder:

```bash
# Python
python -m http.server 5173

# Node
npx serve .
```

Then visit `http://localhost:5173`.

## Features

- **Color-sync system** — active shoe / product / swatch recolors the entire UI (accent, glows, CTAs, ambient blobs)
- **3D hero carousel** — floating sneakers with tilt, auto-rotate, keyboard arrows
- **Product detail page (modal)** — gallery, sizes, qty, color variants, specs, add to bag
- **Cart UI** — drawer with qty controls, subtotal, checkout success (persisted in `localStorage`)
- **Sound design** — Web Audio API whooshes, clicks, cart chimes (toggle in nav)
- **WebGL shoe** — procedural Three.js sneaker, drag to orbit, scroll to zoom, color-sync materials
- **Scroll film** — multi-layer experience section with floating product parallax
- **Horizontal drops** — pinned GSAP track
- **Custom cursor**, magnetic buttons, loader, particles, marquee bands
- **Unsplash** product & lifestyle imagery

## Stack

- HTML / CSS / vanilla JS modules (`catalog`, `sound`, `cart`, `product`, `shoe3d`, `app`)
- [GSAP](https://gsap.com/) + ScrollTrigger
- [Lenis](https://github.com/darkroomengineering/lenis) smooth scroll
- [Three.js](https://threejs.org/) r128
- Google Fonts: Bebas Neue, Syne, Space Grotesk
