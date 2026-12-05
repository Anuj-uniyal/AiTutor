# Vendored Third-Party Libraries

All client-side dependencies are vendored locally for offline/CSP compliance (`default-src 'self'`, zero external CDNs).

| Library | Pinned Version | Source URL | License | Files Vendored |
|---|---|---|---|---|
| **Three.js** | `0.170.0` | `https://registry.npmjs.org/three/-/three-0.170.0.tgz` (https://threejs.org/) | MIT (`vendor/three/LICENSE`) | `vendor/three/three.module.min.js` |
| **GSAP** | `3.12.5` | `https://registry.npmjs.org/gsap/-/gsap-3.12.5.tgz` (https://gsap.com/) | GreenSock Standard "No Charge" License (`vendor/gsap/LICENSE`) | `vendor/gsap/index.js`, `gsap-core.js`, `CSSPlugin.js`, `ScrollTrigger.js`, `Observer.js` |

Combined gzipped size of all vendored ES modules: ~273 KB (279,498 bytes).
