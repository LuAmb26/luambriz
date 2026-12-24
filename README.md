# Lu Ambriz

The website of Lu Ambriz, Mexico City artist: UTXO art on Bitcoin, Ordinals, ACME works and physical pieces paired with NFTs. English and Spanish.

- **Website:** https://luambriz.ar.io/
- **Direct (GitHub Pages):** https://luamb26.github.io/luambriz/

## How it is served

- This repository is the whole site. GitHub Pages serves it from the `main` branch (root folder).
- `index.html` is the full single-page site. `img/`, `vid/` and `fonts/` hold its media and fonts, and `js/three.module.min.js` is Three.js r160 for the 3D hero.
- Everything loads from this repository, except live numbers: the latest Bitcoin block height from mempool.space, or blockstream.info as backup (header chip, confirmations); the bitcoin price from mempool.space (US dollars) and, in Spanish, from Coinbase (pesos); open dispensers from the Counterparty API; and edition counts from acme.pics (Collect, work pages, Home). If one can't load, the page keeps the figures read on December 24, 2026.
- `work/`, `story/`, `physical/`, `onchain/`, `collect/` and `es/` (with the same tabs inside) are entry pages for search engines: the same page, opening on that tab (in Spanish under `es/`), each with its own title and description. `sitemap.xml` lists them; to have Google list them sooner, add https://luamb26.github.io/luambriz/ in Google Search Console and submit the sitemap (optional).
- `w/` and `es/w/` hold one small page per work (https://luamb26.github.io/luambriz/w/stamp-434095.html) and a plain list of all works, for sharing, search and browsers without JavaScript; `og/` holds their share images. The site's share button copies these addresses. On https://luambriz.ar.io/ the same addresses open the work on the full site.
- Spanish links: https://luambriz.ar.io/#es opens the site in Spanish, and so does any section with `es.` in front (`#es.work`, `#es.w-s17584`). Visitors whose browser is set to Spanish are offered Spanish once.
- The Spanish version has its own look: papel picado, painted-sign letters, talavera and lotería cards. On September 15 and 16 it wears the flag's colors, and on November 1 and 2 marigold and purple, by the date in Mexico City. To see those days at any time: https://luamb26.github.io/luambriz/?fecha=09-16#es and https://luamb26.github.io/luambriz/?fecha=11-02#es.
- `404.html` is the page-not-found page; it forwards short addresses such as `/luambriz/w-s17584` to that work.
- `img/w160`, `img/w360`, `img/w720` and `img/w1280` hold smaller WebP copies of large photos; the page picks one by screen size and shows the original in the viewer.
- `play/` holds two rooms the site opens full-screen: Lotería de bloques (`#loteria`) and Noche de nodos (`#noche`). They are built from this page's own catalogue and images; `play/three/` is a Three.js build (WebGPU, falling back to WebGL 2) used only there. Like the header chip, the rooms read the latest Bitcoin block from mempool.space (blockstream.info as backup); the node count in Noche de nodos is a bitnodes.io snapshot taken when the site was built.
- https://luambriz.ar.io/ is an ArNS name on Arweave. It points to a small frame page (`arweave/site/`) that shows this GitHub Pages site full-window. Updates pushed here appear there with no re-publishing.
- `arweave/deploy-arweave.sh` publishes the frame page, following `arweave/GO_LIVE.md`. Re-publish when files in `arweave/site/` change: after a new work, so that its luambriz.ar.io link shows its own picture (until then the link still opens the work).

## Credits

Artwork, photographs and text © Lu Ambriz. All rights reserved.
Three.js © three.js authors (MIT). Fonts: Geist and Geist Mono, Anton (SIL Open Font License 1.1).
