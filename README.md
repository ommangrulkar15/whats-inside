# What's Inside? Small print, made big

An interactive demo that reads the back of a food pack and makes the serious line big, for each person at home. It is a student UI/UX project. This repository holds the website and the **demo**. The real app, still an early version, is here: https://github.com/ommangrulkar15/whats-inside-app

**Website and demo:** https://ommangrulkar15.github.io/whats-inside/

**The app:** https://ommangrulkar15.github.io/whats-inside-app/

![The website](public/img/lens.webp)

## What it does

- Reads a photo of the printed label on your own device. Photos are not uploaded.
- Checks each person's avoid list, including "may contain" lines.
- Follows the small \* on the front to its note on the back.
- Adds up the printed numbers for the whole pack.

## What it is not

It only shows what a pack prints. It is not a doctor, a nutritionist, a food expert or an FSSAI service, and it gives no health advice. It can misread print, so always check the pack yourself.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm test           # the label-reading rules
npm run test:app   # uses the built demo in Edge or Chrome
npm run build      # output in dist/
npm run deploy     # builds for GitHub Pages and publishes the gh-pages branch
```

- `/` is the website, `/app/` is the demo in full screen.
- `src/app/engine.ts` holds every reading rule and word list. Change it only with a test. A missed allergen is the worst bug this project can have.

## Built with

React, Motion, GSAP, Lenis, Radix Tabs, Lucide icons and Tesseract.js. The hero lens and the theme switch are adapted from Magic UI (MIT). Barcodes are looked up in Open Food Facts (data under the ODbL). Designed in Figma, with Claude as an AI assistant.

All packs, brands and people are made up. Photo credits: [CREDITS.md](CREDITS.md).
