import type { Frame } from "../../../engine/simulationEngine";
import { DOM_NODES, HTML_TEXT } from "../../../data/document";
import { C, Chip, Fade, Hot, Plate, T } from "../../../components/illustrations/primitives";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import { DomTree, Overlap } from "./shared";

const bytes = [...new TextEncoder().encode(HTML_TEXT.slice(0, 64))].map((b) =>
  b.toString(16).padStart(2, "0").toUpperCase(),
);
const TOKENS = [
  "DOCTYPE",
  "<html>",
  "<head>",
  "<title>",
  '"Products"',
  "</title>",
  "<link>",
  "<body>",
  "<div>",
  "<h1>",
  '"Trail Runner"',
  "</h1>",
];

export default function ParseScene({ f }: Readonly<{ f: Frame }>) {
  const nBytes = Math.ceil(f.p("bytes") * 40);
  const chars = HTML_TEXT.slice(0, Math.round(f.p("decode") * 92)).split("\n");
  const nTok = Math.ceil(f.p("tokens") * TOKENS.length);
  const nodes = Math.ceil(f.p("dom") * DOM_NODES.length);
  return (
    <g>
      <Plate
        x={16}
        y={16}
        w={250}
        h={200}
        title="1 · Bytes"
        color={C.net}
        active={f.active("bytes")}
      />
      <Plate
        x={296}
        y={16}
        w={300}
        h={200}
        title="2 · Characters (UTF-8)"
        color={C.html}
        active={f.active("decode")}
      />
      <Plate
        x={626}
        y={16}
        w={340}
        h={200}
        title="3 · Tokens"
        color={C.html}
        active={f.active("tokens")}
      />
      <Plate
        x={986}
        y={16}
        w={198}
        h={200}
        title="Preload scanner"
        color={C.css}
        active={f.active("scan")}
      />
      <Hot id="parser" label="HTML bytes">
        {bytes.slice(0, nBytes).map((b, i) => (
          <T
            key={i}
            x={40 + (i % 8) * 29}
            y={70 + Math.floor(i / 8) * 26}
            mono
            size={12}
            color={C.net}
          >
            {b}
          </T>
        ))}
      </Hot>
      <Hot id="parser" label="Character decoder">
        {chars.map((line, i) => (
          <T key={i} x={310} y={68 + i * 24} anchor="start" mono size={12}>
            {line.slice(0, 38)}
          </T>
        ))}
      </Hot>
      <Hot id="parser" label="Tokenizer">
        {TOKENS.map((tk, i) => (
          <Chip
            key={tk}
            x={682 + (i % 3) * 112}
            y={66 + Math.floor(i / 3) * 34}
            w={106}
            size={11}
            label={tk}
            color={C.html}
            on={i < nTok}
          />
        ))}
      </Hot>
      <Hot id="parser" label="Preload scanner">
        <T x={1085} y={64} size={12} color={C.muted}>
          looks ahead
        </T>
        <Chip x={1085} y={104} w={170} label="GET /app.css" color={C.css} on={f.p("scan") > 0.4} />
        <Chip x={1085} y={142} w={170} label="GET /client.js" color={C.js} on={f.p("scan") > 0.7} />
        <Chip x={1085} y={180} w={170} label="GET /shoe.webp" color={C.net} on={f.done("scan")} />
      </Hot>
      <ConnectionPath
        path={[
          [266, 120],
          [296, 120],
        ]}
        color={C.net}
      />
      <ConnectionPath
        path={[
          [596, 120],
          [626, 120],
        ]}
        color={C.html}
      />
      <Packet
        path={[
          [255, 120],
          [308, 120],
        ]}
        f={(f.p("decode") * 4) % 1}
        type="html"
      />
      <Packet
        path={[
          [585, 120],
          [638, 120],
        ]}
        f={(f.p("tokens") * 4) % 1}
        type="html"
      />

      <Plate
        x={16}
        y={240}
        w={1168}
        h={350}
        title="4 · Tree builder → DOM (click a node)"
        color={C.html}
        active={f.active("dom")}
      />
      <Hot id="parser" label="HTML parser">
        <path
          d="M1088 262h72l-26 30v24l-20 10v-34z"
          style={{ fill: "color-mix(in srgb, var(--html) 25%, var(--surface))", stroke: C.html }}
        />
      </Hot>
      <Fade show={nTok > 0}>
        <Packet
          path={[
            [800, 200],
            [600, 280],
          ]}
          f={(f.p("dom") * 9) % 1}
          type="html"
          label={nodes < DOM_NODES.length ? DOM_NODES[nodes]?.tag : undefined}
        />
      </Fade>
      <DomTree x={55} y={280} w={1080} h={285} count={nodes} />
      <Overlap f={f} />
    </g>
  );
}
