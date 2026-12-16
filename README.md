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

Restaurant cards use `public/img/<name>.jpg` (snacks, biryani, pizza, chinese, dessert, bowl). If a photo is missing, the app falls back to the bundled `<name>.svg` illustration. To restore the original photos, run `sh scripts/download-food-photos.sh` (macOS/Linux) or `powershell -ExecutionPolicy Bypass -File scripts\download-food-photos.ps1` (Windows), or save your own JPEGs under those names, then commit and redeploy.

## Delivery map

The live map is drawn in the app (a canvas road network with streets, a river, parks and buildings), so it needs no map tiles, API keys or internet access. The delivery partner follows the road network (shortest path through each pickup), slows for corners and stops at each pickup. Place names and layout are illustrative, not real geography.

### Photo credits

Unless you add your own `public/img/*.jpg`, restaurant photos load from Wikimedia Commons (Creative Commons licences; the author and licence are on each file page, linked from the Food page footer): Samosa-and-Chatni.jpg, "Hyderabadi_Dum_Biryani".jpg, Eq_it-na_pizza-margherita_sep2005_sml.jpg, Subgum_chow_mein.jpg, Choc-Chip-Cookie.jpg and Good_Food_Display_-_NCI_Visuals_Online.jpg. If a photo fails to load, the app shows the bundled illustration instead.
