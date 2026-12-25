# Find Your Santa: Merry Christmas

A cozy 3D twilight Christmas exploration game built with **Three.js**, **TypeScript**, and **Vite**.

![Starlight Locality preview](public/og-image.png)

## Highlights
- Start inside your own cottage (`#2`) with a Christmas Morning Note.
- Choose between two stylized characters (**Girl** in lavender peacoat and earmuffs, **Boy** in teal parka and cuffed beanie).
- Explore **Starlight Locality**: named streets, Central Plaza with compass stone and towering tree, Frozen Wishing Pond with frosted-ice GLSL shader, Carol Gazebo, Wishing Well, and 13 varied cottages lit with cascading fairy lights.
- Discover a flower-basket vintage bicycle ridden into Central Plaza by a neighbor from `#24`, wait for his greeting, and press **`F`** to ride.
- Follow a strict sequential 6-clue chain with tailored CTAs, Journal (`J`), and Locality Map (`M`).
- Meet friendly neighbors who step out of hinged doors to greet you, then find **Santa Claus** inside `#18 Cream Tudor` for an interactive ribbon-and-lid gift unboxing and greeting card letter.
- Procedural Web Audio soundscape (with Mute toggle), selective `UnrealBloomPass` on lights only, responsive mobile layout with touch controls, and a deterministic 1,000-seed route verification test.

## Controls
- **`WASD` / Arrow Keys**: Move (or touch D-pad on mobile)
- **`Shift`**: Jog / Pedal faster
- **`E`**: Inspect clues, knock on doors, unwrap gift
- **`F`**: Mount / Dismount bicycle (once unlocked)
- **`B`**: Ring bicycle bell
- **`J`**: Clue Journal | **`M`**: Locality Map | **`Esc`**: Close modal
- **Mouse Drag / Scroll**: Orbit camera and zoom

## Development
```bash
npm install
npm run dev
```

## Build & Verify
```bash
npm run build
npm run test:seeds
```

## Iframe Embed Snippet
Once deployed (for example on Vercel, Netlify, or GitHub Pages), you can embed the game cleanly on another site:

```html
<iframe
  src="https://YOUR-DEPLOYED-URL/"
  title="Find Your Santa: Merry Christmas"
  width="100%"
  height="680"
  style="border: 0; border-radius: 16px; overflow: hidden;"
  allow="autoplay; fullscreen"
  loading="lazy"
></iframe>
```

> **Note for WhatsApp Link Previews:** WhatsApp generates link preview cards using the Open Graph tags (`og:title`, `og:description`, and `og:image`) inside `index.html`. After deploying to a live HTTPS domain, consider changing `/og-image.png` to your full absolute URL (`https://YOUR-DEPLOYED-URL/og-image.png`) so WhatsApp crawlers always resolve the preview image reliably.
