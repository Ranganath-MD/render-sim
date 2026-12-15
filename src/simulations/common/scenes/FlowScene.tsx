import type { Frame } from "../../../engine/simulationEngine";
import type { Point } from "../../../engine/packetEngine";
import type { Actor } from "../../../types/simulation";
import { C, Fade, Hot, mix, T, Chip } from "../../../components/illustrations/primitives";
import {
  BrowserWindow,
  CDN,
  Database,
  ServerRack,
} from "../../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import { PRODUCT } from "../../../data/document";

const POS: Record<Actor, Point> = {
  browser: [262, 480],
  cdn: [540, 480],
  server: [900, 480],
  storage: [540, 250],
  database: [1090, 300],
};

/** Generic "who talks to whom" scene driven entirely by the stage's flow spec. */
export default function FlowScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const flow = f.stage.flow!;
  const used = new Set<Actor>(["browser"]);
  flow.packets.forEach((p) => {
    used.add(p.from);
    used.add(p.to);
  });
  const pairs = new Map<string, [Actor, Actor]>();
  flow.packets.forEach((p) => pairs.set([p.from, p.to].sort().join("-"), [p.from, p.to]));
  const sending = flow.packets.some((p) => f.active(p.op));
  const fetchPage = f.stage.id === "fetch";
  const received = f.p("send") || f.p("res");
  return (
    <g>
      {[...pairs.values()].map(([a, b]) => (
        <ConnectionPath
          key={a + b}
          path={[POS[a], POS[b]]}
          color={C.net}
          flow={sending ? t : undefined}
        />
      ))}

      <Hot id="browser" label="Browser">
        <BrowserWindow
          x={20}
          y={360}
          w={242}
          h={220}
          url="shop.example.com"
          progress={fetchPage ? undefined : received}
        >
          <g transform="translate(12 68)">
            {fetchPage ? (
              <>
                {[0, 1, 2].map((i) => (
                  <rect
                    key={i}
                    className={f.done("res") ? undefined : "shimmer"}
                    x={0}
                    y={i * 36}
                    width={f.done("res") ? 218 - i * 30 : 218}
                    height={26}
                    rx={4}
                    style={{ fill: f.done("res") ? mix(C.accent, 25) : mix(C.muted, 20) }}
                  />
                ))}
                <T x={109} y={128} size={12} color={C.muted}>
                  {f.done("res")
                    ? `${PRODUCT.name} · ${PRODUCT.price}`
                    : "skeleton: placeholders only"}
                </T>
              </>
            ) : (
              <>
                <rect width={218} height={10} rx={5} style={{ fill: C.canvas, stroke: C.line }} />
                <rect width={218 * received} height={10} rx={5} style={{ fill: C.html }} />
                <T x={109} y={44} mono size={12}>
                  {received >= 1 ? "file received" : "waiting for HTML"}
                </T>
              </>
            )}
          </g>
        </BrowserWindow>
      </Hot>
      <Fade show={used.has("cdn")} dim={0.25}>
        <Hot id="cdn" label="CDN">
          <CDN
            x={POS.cdn[0]}
            y={560}
            active={f.active("get") || f.active("lookup") || f.active("send") || f.active("fwd")}
          />
          <T x={540} y={618}>
            CDN edge
          </T>
        </Hot>
      </Fade>
      <Fade show={used.has("server")} dim={0.2}>
        <Hot id="server" label="Application server">
          <ServerRack
            x={POS.server[0]}
            y={560}
            active={f.active("fwd") || f.active("query") || f.active("res")}
            load={1}
          />
          <T x={900} y={618}>
            App server
          </T>
        </Hot>
      </Fade>
      {used.has("database") && (
        <Hot id="database" label="Database">
          <Database x={1090} y={350} active={f.active("rows") || f.active("query")} />
          <T x={1090} y={394}>
            Database
          </T>
        </Hot>
      )}
      {used.has("storage") && (
        <Hot id="storage" label="Origin storage">
          <Database x={540} y={300} active={f.active("origin") || f.active("back")} />
          <T x={540} y={344}>
            Origin storage
          </T>
        </Hot>
      )}

      {flow.packets.map((p) => (
        <Packet
          key={p.op}
          path={[POS[p.from], POS[p.to]]}
          f={f.p(p.op)}
          type={p.type}
          label={p.label}
        />
      ))}
      {flow.notes?.map(
        (n) =>
          f.on(n.op) && (
            <Chip
              key={n.op + n.text}
              x={POS[n.at][0]}
              y={
                n.at === "storage"
                  ? 190
                  : n.at === "database"
                    ? 220
                    : n.at === "browser"
                      ? 335
                      : 400
              }
              w={Math.max(70, n.text.length * 9 + 20)}
              label={n.text}
              color={n.tone === "bad" ? C.error : n.tone === "good" ? C.accent : C.net}
            />
          ),
      )}
      <T x={600} y={60} size={15} color={C.muted}>
        {f.stage.summary}
      </T>
    </g>
  );
}
