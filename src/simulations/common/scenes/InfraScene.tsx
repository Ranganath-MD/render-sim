import { useSim } from "../../../store/simulationStore";
import { clamp, type Frame } from "../../../engine/simulationEngine";
import type { Point } from "../../../engine/packetEngine";
import { HTML_BYTES } from "../../../data/document";
import { C, Chip, Fade, Hot, mix, T } from "../../../components/illustrations/primitives";
import {
  BrowserWindow,
  CDN,
  HtmlLayers,
  LoadBalancer,
  ReverseProxy,
  ServerRack,
} from "../../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";

const Y = 560;
const B: Point = [330, Y - 40],
  CD: Point = [500, Y - 40],
  LB: Point = [690, Y - 40],
  PX: Point = [850, Y - 40],
  APP: Point = [1070, Y - 40];
const RES: Point = [500, 210];
const ZONES = [
  { n: "root", x: 690 },
  { n: ".com TLD", x: 860 },
  { n: "authoritative", x: 1050 },
];

function IsoGrid() {
  return (
    <g style={{ stroke: C.line }} opacity={0.35}>
      {Array.from({ length: 15 }, (_, i) => (
        <g key={i}>
          <path d={`M${i * 100 - 200} 700l520 -300`} />
          <path d={`M${i * 100 - 200} 400l520 300`} />
        </g>
      ))}
    </g>
  );
}

function BrowserRequest({ f, typed }: { f: Frame; typed: string }) {
  if (f.stage.id !== "request") return null;
  return (
    <rect
      x={40 + Math.max(0, typed.length - 8) * 7.2}
      y={35}
      width={2}
      height={14}
      style={{ fill: C.text }}
    />
  );
}

function BrowserRequestContent({ f }: { f: Frame }) {
  if (f.stage.id !== "request") return null;
  return (
    <>
      <rect x={0} y={0} width={262} height={136} rx={4} style={{ fill: C.canvas }} />
      <g transform="translate(96 40)">
        <rect
          width={70}
          height={42}
          rx={6}
          style={{ fill: mix(C.net, f.active("enter") ? 55 : 14), stroke: C.net }}
        />
        <T x={35} y={27} mono>
          Enter ↵
        </T>
      </g>
      <T x={131} y={112} size={12} color={C.muted}>
        {requestStatus(f)}
      </T>
    </>
  );
}

function requestStatus(f: Frame): string {
  if (f.done("emit")) return "waiting for address and connection";
  if (f.done("type")) return "navigation started";
  return "typing the address";
}

function BrowserDnsContent({ f }: { f: Frame }) {
  if (f.stage.id !== "dns") return null;
  return (
    <>
      <Chip
        x={131}
        y={30}
        w={240}
        label={f.done("cache") ? "browser DNS cache: miss" : "checking browser cache…"}
        color={C.net}
      />
      <Chip
        x={131}
        y={64}
        w={240}
        label="OS DNS cache: miss"
        color={C.net}
        on={f.p("cache") > 0.5}
      />
      <Chip x={131} y={108} w={240} label="203.0.113.10" color={C.accent} on={f.done("reply")} />
    </>
  );
}

function BrowserConnectContent({ f }: { f: Frame }) {
  if (f.stage.id !== "connect") return null;
  return (
    <>
      <path
        d="M113 58V42a18 18 0 0 1 36 0V58"
        fill="none"
        style={{ stroke: f.on("secure") ? C.accent : C.muted }}
        strokeWidth={6}
      />
      <rect
        x={103}
        y={56}
        width={56}
        height={42}
        rx={6}
        style={{
          fill: mix(C.accent, f.on("secure") ? 60 : 8),
          stroke: f.on("secure") ? C.accent : C.muted,
        }}
      />
      <T x={131} y={122} size={12} color={C.muted}>
        {f.on("secure") ? "TLS 1.3 channel ready" : "not yet secure"}
      </T>
    </>
  );
}

function BrowserTransferContent({ f, received }: { f: Frame; received: number }) {
  if (f.stage.id !== "transfer") return null;
  return (
    <>
      <rect
        x={10}
        y={8}
        width={242}
        height={14}
        rx={7}
        style={{ fill: C.canvas, stroke: C.line }}
      />
      <rect x={10} y={8} width={242 * received} height={14} rx={7} style={{ fill: C.html }} />
      <T
        x={131}
        y={44}
        mono
        size={13}
      >{`${Math.round(received * HTML_BYTES)} / ${HTML_BYTES} bytes`}</T>
      <g transform="translate(131 116)">
        <HtmlLayers x={-30} y={0} built={received} />
      </g>
    </>
  );
}

function DnsInfrastructure({ f, t }: { f: Frame; t: number }) {
  if (f.stage.id !== "dns") return null;
  return (
    <>
      {ZONES.map((zone, i) => {
        const key = ["root", "tld", "auth"][i];
        return (
          <g key={key}>
            <ConnectionPath
              path={[
                [RES[0] + 30, 170],
                [zone.x, 110],
              ]}
              color={f.active(key) ? C.net : C.line}
            />
            <Hot id="dns" label={`${zone.n} name server`}>
              <ServerRack x={zone.x} y={125} scale={0.45} active={f.active(key)} load={f.p(key)} />
            </Hot>
            <T x={zone.x} y={150} size={13}>
              {zone.n}
            </T>
            <T x={zone.x} y={168} size={12} mono color={C.accent} opacity={f.done(key) ? 1 : 0}>
              {["→ ask .com", "→ ask ns1", "A 203.0.113.10"][i]}
            </T>
            <Packet
              path={[
                [RES[0] + 30, 170],
                [zone.x, 110],
                [RES[0] + 30, 170],
              ]}
              f={f.p(key)}
              type="dns"
              label={f.p(key) < 0.5 ? "A?" : "reply"}
            />
          </g>
        );
      })}
      <ConnectionPath
        path={[
          [200, 340],
          [200, 190],
          [460, 190],
        ]}
        color={C.net}
        flow={t}
      />
      <Packet
        path={[
          [200, 340],
          [200, 190],
          [460, 190],
        ]}
        f={f.p("ask")}
        type="dns"
        label="shop.example.com"
      />
      <Packet
        path={[
          [460, 190],
          [200, 190],
          [200, 340],
        ]}
        f={f.p("reply")}
        type="dns"
        label="203.0.113.10"
      />
    </>
  );
}

function RequestHeaders({ f }: { f: Frame }) {
  if (f.stage.id !== "request") return null;
  const headers: [string, string, string][] = [
    ["GET /products HTTP/2", C.net, "method and path"],
    ["host: shop.example.com", C.text, "destination"],
    ["accept: text/html,*/*;q=0.8", C.text, "what it can read"],
    ["accept-encoding: br, gzip", C.text, "compression"],
    ["accept-language: en-IN", C.text, "locale"],
    ["cookie: session=8f3a…", C.accent, "who you are"],
    ["user-agent: Mozilla/5.0 …", C.muted, "which browser"],
  ];
  return (
    <>
      <g transform="translate(350 60)">
        {headers.map(([line, color, note], i) => {
          const shown = f.p("build") * 7 > i;
          return (
            <g
              key={line}
              style={{
                opacity: shown ? 1 : 0,
                transform: shown ? "none" : "translateX(-24px)",
                transition: "all .25s",
              }}
            >
              <path
                d={`M0 ${i * 34}h300l14 12-14 12H0z`}
                style={{ fill: mix(C.net, i ? 8 : 20), stroke: C.line }}
              />
              <T x={12} y={i * 34 + 17} anchor="start" mono size={13} color={color}>
                {line}
              </T>
              <T x={326} y={i * 34 + 17} anchor="start" size={13} color={C.muted}>
                {note}
              </T>
            </g>
          );
        })}
      </g>
      <Packet path={[B, [405, Y - 40]]} f={f.p("emit")} type="http" label="GET /products" hold />
    </>
  );
}

function ConnectHandshake({ f }: { f: Frame }) {
  if (f.stage.id !== "connect") return null;
  const endpoints: [number, string][] = [
    [390, "Browser"],
    [700, "CDN edge"],
  ];
  const messages = [
    ["syn", "SYN", 1, "tcp"],
    ["synack", "SYN-ACK", -1, "tcp"],
    ["ack", "ACK", 1, "tcp"],
    ["hello", "ClientHello", 1, "tls"],
    ["server", "ServerHello + cert", -1, "tls"],
    ["finished", "Finished", 1, "tls"],
  ] as const;

  return (
    <g>
      {endpoints.map(([x, name]) => (
        <g key={name}>
          <path d={`M${x} 62V318`} style={{ stroke: C.line }} strokeWidth={4} />
          <T x={x} y={48} weight={600}>
            {name}
          </T>
        </g>
      ))}
      {messages.map(([key, label, direction, type], i) => {
        const y = 76 + i * 40;
        const path: Point[] =
          direction > 0
            ? [
                [390, y],
                [700, y + 30],
              ]
            : [
                [700, y],
                [390, y + 30],
              ];
        return (
          <g key={key}>
            <Fade show={f.done(key)}>
              <path
                d={`M${path[0][0]} ${path[0][1]}L${path[1][0]} ${path[1][1]}`}
                style={{ stroke: type === "tls" ? C.accent : C.net }}
                strokeDasharray="4 6"
              />
              <circle
                cx={path[1][0]}
                cy={path[1][1]}
                r={4}
                style={{ fill: type === "tls" ? C.accent : C.net }}
              />
              <T x={725} y={y + 22} anchor="start" mono size={13}>
                {label}
              </T>
            </Fade>
            <Packet path={path} f={f.p(key)} type={type} label={label} />
          </g>
        );
      })}
      <T x={365} y={136} anchor="end" color={C.net} opacity={f.done("ack") ? 1 : 0}>
        TCP open
      </T>
      <T x={365} y={272} anchor="end" color={C.accent} opacity={f.on("secure") ? 1 : 0}>
        TLS established
      </T>
    </g>
  );
}

function infrastructureState(f: Frame) {
  const stageId = f.stage.id;
  const route = stageId === "route";
  const back = stageId === "transfer";
  const connect = stageId === "connect";
  return {
    atCdn:
      (route && f.on("toCdn") && f.done("toCdn") && !f.done("toLb")) ||
      (connect && f.on("syn")) ||
      (back && f.active("cdn")),
    serverOn: (route && f.done("toApp")) || (back && !f.done("send")),
    lbOn: (route && f.done("toLb") && !f.done("toApp")) || (back && f.active("proxy")),
    pxOn: (route && f.done("toProxy") && !f.done("toApp")) || (back && f.active("proxy")),
  };
}

function loadBalancerPick(f: Frame): number {
  if (f.stage.id !== "route") return 0;
  if (f.p("pick") > 0.6) return 2;
  if (f.active("pick")) return 1 + Math.floor(f.p("pick") * 5);
  return 0;
}

export default function InfraScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const iso = useSim((s) => s.view === "iso");
  const id = f.stage.id;
  const req = id === "request",
    dns = id === "dns",
    con = id === "connect",
    route = id === "route",
    back = id === "transfer";

  const url = "https://shop.example.com/products";
  const typed = req ? url.slice(0, Math.round(url.length * f.p("type"))) : url;

  const { atCdn, serverOn, lbOn, pxOn } = infrastructureState(f);
  const received = back ? f.p("send") : 0;

  return (
    <g>
      {iso && <IsoGrid />}

      <ConnectionPath
        path={[B, CD, LB, PX, APP]}
        color={C.net}
        flow={route || back ? (back ? -t : t) : undefined}
      />

      <Hot id="browser" label="Browser">
        <BrowserWindow
          x={24}
          y={340}
          w={290}
          h={220}
          url={typed.length > 33 ? typed.slice(8) : typed.replace("https://", "")}
          progress={back ? received : undefined}
        >
          {req && !f.done("type") && <BrowserRequest f={f} typed={typed} />}
          <g transform="translate(14 68)">
            <BrowserRequestContent f={f} />
            <BrowserDnsContent f={f} />
            <BrowserConnectContent f={f} />
            {route && (
              <T x={131} y={70} color={C.muted}>
                Waiting for response…
              </T>
            )}
            <BrowserTransferContent f={f} received={received} />
          </g>
        </BrowserWindow>
      </Hot>

      <Fade show={dns}>
        <Hot id="dns" label="DNS resolver">
          <ServerRack x={500} y={230} scale={0.62} active={dns} load={f.p("ask")} />
          <T x={500} y={258}>
            DNS resolver
          </T>
        </Hot>
      </Fade>
      <DnsInfrastructure f={f} t={t} />

      <Hot id="cdn" label="CDN">
        <CDN x={500} y={Y} active={atCdn} />
        <T x={500} y={Y + 58}>
          CDN edge
        </T>
      </Hot>
      <Fade show={!dns && !con} dim={0.25}>
        <Hot id="lb" label="Load balancer">
          <LoadBalancer x={690} y={Y} active={lbOn} pick={loadBalancerPick(f)} />
          <T x={690} y={Y + 58}>
            Load balancer
          </T>
        </Hot>
        <Hot id="proxy" label="Reverse proxy">
          <ReverseProxy x={850} y={Y} active={pxOn} />
          <T x={850} y={Y + 58}>
            Reverse proxy
          </T>
        </Hot>
        <Hot id="server" label="Application server">
          <g opacity={0.45}>
            <ServerRack x={1120} y={Y - 140} scale={0.62} />
            <ServerRack x={1150} y={Y + 40} scale={0.62} />
          </g>
          <ServerRack x={1070} y={Y} active={serverOn} load={1} />
          <T x={1070} y={Y + 58}>
            App server 2
          </T>
        </Hot>
      </Fade>

      <RequestHeaders f={f} />
      <ConnectHandshake f={f} />

      {route && (
        <>
          <g transform="translate(400 250)">
            <Fade show={f.on("lookup")}>
              <path
                d="M0 0h200v70H0zM0 35h200"
                fill="none"
                style={{ stroke: C.line }}
                strokeWidth={1.5}
              />
              <T x={100} y={23} mono size={13}>
                key: GET /products
              </T>
              <rect
                x={1}
                y={36}
                width={198 * f.p("lookup")}
                height={33}
                style={{ fill: mix(f.done("miss") ? C.error : C.net, 25) }}
              />
              <T x={100} y={58} mono size={13} color={f.on("miss") ? C.error : C.muted}>
                {f.on("miss") ? "MISS → go to origin" : "searching edge cache"}
              </T>
            </Fade>
          </g>
          <Packet path={[B, CD]} f={f.p("toCdn")} type="http" label="GET" />
          <Packet path={[CD, LB]} f={f.p("toLb")} type="http" label="GET" />
          <Packet path={[LB, PX]} f={f.p("toProxy")} type="http" label="GET" />
          <Packet path={[PX, APP]} f={f.p("toApp")} type="http" label="GET" />
        </>
      )}

      {back && (
        <>
          <Fade show={!f.done("send")}>
            <HtmlLayers x={1010} y={350} />
            <T x={1040} y={260} size={13}>
              complete HTML body
            </T>
          </Fade>
          <Packet path={[APP, PX, LB]} f={f.p("proxy")} type="html" label="200 OK" />
          <Packet path={[LB, CD]} f={f.p("cdn")} type="html" label="200 OK" />
          {Array.from({ length: 6 }, (_, i) => (
            <Packet
              key={i}
              path={[CD, B]}
              f={clamp(f.p("send") * 1.9 - i * 0.18)}
              type="html"
              label={`${i + 1}/6`}
            />
          ))}
          <g
            className="hot"
            role="button"
            tabIndex={0}
            onClick={() => useSim.getState().set({ showHtml: true })}
            onKeyDown={(e) => {
              if (e.key === "Enter") useSim.getState().set({ showHtml: true });
            }}
          >
            <rect
              x={60}
              y={276}
              width={210}
              height={36}
              rx={4}
              style={{ fill: mix(C.html, 20), stroke: C.html }}
            />
            <T x={165} y={299}>
              View response HTML
            </T>
          </g>
        </>
      )}
    </g>
  );
}
