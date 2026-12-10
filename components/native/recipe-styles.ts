// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes. Rules that fetch, execute or
// cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#101318;--surface:#1a1f27;--text:#f3f1ec;--accent:#f2b544;--secondary:#9aa3ad;--radius-card:16px;--radius-control:10px;--max-width:1160px}html{background:var(--background);color:var(--text);font-family:'Familjen Grotesk',sans-serif;font-size:18px;line-height:1.6}body{margin:0}h1,h2,h3{font-family:'Anybody','Familjen Grotesk',sans-serif;font-weight:700;letter-spacing:-0.01em;text-wrap:balance}p,li,figcaption{text-wrap:pretty}a{color:var(--accent)}:focus-visible{outline:2px solid var(--accent);outline-offset:2px}@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}";
