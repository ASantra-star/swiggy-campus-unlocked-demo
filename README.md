# Swiggy Campus Unlocked

Build the complete frontend and backend-connected application. Generate all routes and interactions. Do not stop at the landing page. Use reusable components and persistent application state. If MCP connection is not possible directly, create the MCP adapter interface

(Attached: the main build brief "BUILD SWIGGY CAMPUS UNLOCK — INTERACTIVE", plus three follow-up briefs: "Now audit and improve the entire application", "Prepare the application for a live competition demonstration", and "Perform a complete responsive-design and usability audit".)

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7d21b868-b5e1-4d7b-9687-d270b489b2d4).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Deploying to Vercel

1. Push this folder to a GitHub repo and import it in Vercel (framework preset: Other).
2. `vercel.json` already sets the install and build commands (`NITRO_PRESET=vercel npm run build`). No environment variables are needed.
3. Deploy. All state lives in the browser (localStorage), so there is no database to configure.

## Food photos

Restaurant cards use `public/img/<name>.jpg` (snacks, biryani, pizza, chinese, dessert, bowl). If a photo is missing, the app falls back to the bundled `<name>.svg` illustration. To restore the original photos, run `sh scripts/download-food-photos.sh`, or save your own JPEGs under those names, then commit and redeploy.

## Delivery map

The live map uses Leaflet with CARTO / OpenStreetMap tiles (internet access needed for the tiles; attribution is shown on the map). The rider's movement is simulated along the route between the pickup points and CampusDrop. Coordinates for XLRI Delhi-NCR are approximate and the pickup points are illustrative.
