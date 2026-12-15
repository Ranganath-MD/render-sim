/** The one page every stage works on, so bytes, tokens, nodes and pixels all agree. */
export const PRODUCT = { name: "Trail Runner", price: "₹4,999", stock: 12 };

export const HTML_LINES = [
  "<!doctype html>",
  '<html lang="en">',
  "<head>",
  "  <title>Products</title>",
  '  <link rel="stylesheet" href="/app.css">',
  '  <script type="module" src="/client.js"></script>',
  "</head>",
  "<body>",
  '  <div id="root">',
  "    <header><b>Shop</b><nav>Shoes</nav></header>",
  "    <main>",
  `      <h1>${PRODUCT.name}</h1>`,
  '      <img src="/shoe.webp" width="320" height="200" alt="Shoe">',
  `      <p>${PRODUCT.price}</p>`,
  '      <div class="promo">Members only</div>',
  "      <button>Add to cart</button>",
  "    </main>",
  "    <footer>© Shop</footer>",
  "  </div>",
  `  <script id="data" type="application/json">${JSON.stringify(PRODUCT)}</script>`,
  "</body>",
  "</html>",
];
export const HTML_TEXT = HTML_LINES.join("\n");
export const HTML_BYTES = new TextEncoder().encode(HTML_TEXT).length;

export const CSS_RULES = [
  { selector: "body", decls: ["margin: 0", "font: 16px system-ui"] },
  { selector: "header", decls: ["display: flex", "padding: 12px"] },
  { selector: "h1", decls: ["font-size: 28px", "margin: 8px 0"] },
  { selector: ".promo", decls: ["display: none"] },
  { selector: "button", decls: ["background: #65D6B0", "border-radius: 6px"] },
];

export interface DomNode {
  id: string;
  tag: string;
  parent?: string;
  x: number;
  y: number;
  note: string;
  hidden?: boolean;
}

/** x/y are positions in a 0..1 box; each scene scales them to its own space. */
export const DOM_NODES: DomNode[] = [
  {
    id: "document",
    tag: "Document",
    x: 0.5,
    y: 0,
    note: "Root object of the page. Not an element; it owns the tree.",
  },
  {
    id: "html",
    tag: "html",
    parent: "document",
    x: 0.5,
    y: 0.2,
    note: 'document.documentElement. lang="en".',
  },
  {
    id: "head",
    tag: "head",
    parent: "html",
    x: 0.2,
    y: 0.4,
    note: "Metadata. Never rendered.",
    hidden: true,
  },
  {
    id: "title",
    tag: "title",
    parent: "head",
    x: 0.08,
    y: 0.6,
    note: 'Text: "Products". Sets the tab title.',
    hidden: true,
  },
  {
    id: "link",
    tag: "link",
    parent: "head",
    x: 0.27,
    y: 0.6,
    note: 'rel="stylesheet". Starts a CSS request and blocks rendering.',
    hidden: true,
  },
  {
    id: "body",
    tag: "body",
    parent: "html",
    x: 0.67,
    y: 0.4,
    note: "The rendered content of the page.",
  },
  {
    id: "root",
    tag: "div#root",
    parent: "body",
    x: 0.67,
    y: 0.6,
    note: "React hydrates this container with hydrateRoot().",
  },
  {
    id: "header",
    tag: "header",
    parent: "root",
    x: 0.42,
    y: 0.8,
    note: "Holds the logo and navigation.",
  },
  { id: "main", tag: "main", parent: "root", x: 0.68, y: 0.8, note: "The product content." },
  { id: "footer", tag: "footer", parent: "root", x: 0.92, y: 0.8, note: 'Text: "© Shop".' },
  { id: "h1", tag: "h1", parent: "main", x: 0.38, y: 1, note: `Text: "${PRODUCT.name}".` },
  {
    id: "img",
    tag: "img",
    parent: "main",
    x: 0.51,
    y: 1,
    note: "Creating the node does not wait for the image file.",
  },
  { id: "p", tag: "p", parent: "main", x: 0.64, y: 1, note: `Text: "${PRODUCT.price}".` },
  {
    id: "promo",
    tag: "div.promo",
    parent: "main",
    x: 0.79,
    y: 1,
    note: "In the DOM, but display:none keeps it out of the render tree.",
  },
  {
    id: "button",
    tag: "button",
    parent: "main",
    x: 0.95,
    y: 1,
    note: "Visible after first paint. Its React onClick needs hydration.",
  },
];
