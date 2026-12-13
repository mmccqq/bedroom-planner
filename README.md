# 3D bedroom planner

[Open the planner](https://mmccqq.github.io/bedroom-planner/) · [Download the 3D model](https://mmccqq.github.io/bedroom-planner/Bedroom.glb)

[View the flat desk by the window](https://mmccqq.github.io/bedroom-planner/?view=window) · [Download the desk and monitor](https://mmccqq.github.io/bedroom-planner/FlatDesk.glb)

The flat desk starts at 120 × 60 cm with a 75 cm work height. Its 16∶9 display has a 22-inch diagonal, excluding the bezel. The monitor stays the same size as you resize the desk. Older shared links open with the flat desk hidden.

Drag furniture to rearrange the room. Drag the floor to orbit, or switch to **Top view** to see the door swing. Select a piece and press **R** to rotate it. Arrow keys move it 1 cm at a time. Hold Shift for 10 cm.

## Measuring distances

[Open the ruler in Top view](https://mmccqq.github.io/bedroom-planner/?view=plan&measure=1) or choose **Measure** (M). Click or tap two points, or drag between them. The ruler shows centimetres and feet/inches. Drag either endpoint to adjust the reading. Choose **Done** or press Escape to move furniture again.

- **Top view** measures horizontal distances, including gaps between furniture and walls.
- **3D view** and **Window** measure straight between visible surfaces, including height differences. Drag the empty background to orbit.
- **Snap** helps pick edges and corners. Switch it off for free placement. Measurements are temporary and excluded from shared layouts.

Room and furniture measurements are estimates. Verify actual dimensions before relying on a fit or clearance warning.

## Sharing

- Send the [main link](https://mmccqq.github.io/bedroom-planner/) for the latest published starting layout.
- Choose **Share → Copy link** to send the exact current layout. Furniture positions, sizes, visibility, room dimensions and the door angle are stored in the URL fragment. Anyone who receives the link can see those settings.
- Choose **Save layout** for an editable offline HTML file or **Export 3D** for a GLB of the visible pieces.

Changes in one browser stay local. A shared arrangement is a snapshot. Copy a fresh link to share a subsequent change.

## Updating the site

Edit [src/layout.json](src/layout.json) for changes to the default room. The main room width and depth are W and D. The closet alcove adds width E over depth C. All four values are in metres. The entry door angle is in degrees from 0 to 135.

Each furniture item uses x and z for its centre measured from the desk wall and headboard wall. The width w and depth d are in metres before rotation. Set a to 0, 90, 180 or 270 degrees. Set show to true or false. Preserve the order of the seven pieces so existing links keep working.

1. Bed
2. Nightstand and lamp
3. Loveseat
4. Dresser and TV
5. Desk and hutch
6. Office chair
7. Flat desk and 22-inch monitor

The interface is in [src/template.html](src/template.html) and [src/app.js](src/app.js). Room geometry and furniture are in [src/model.js](src/model.js). [src/textures.cjs](src/textures.cjs) generates the textures.

Push changes to main. [GitHub Actions](https://github.com/mmccqq/bedroom-planner/actions/workflows/pages.yml) builds, tests, then publishes the site at the same URL. A failed build leaves the previous deployment in place.

## Local preview

Use Node.js 24, npm and Python 3.

```sh
npm ci
npm run build
npm test
npm run preview
```

Visit http://127.0.0.1:8341/ or open dist/index.html directly in a WebGL 2 browser. Run the build again after edits.
