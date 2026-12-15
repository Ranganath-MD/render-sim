import type { StageDef } from "../../types/simulation";
import * as s from "../common/stages";

export default function ssr(c: s.Ctx): StageDef[] {
  const server = c.m.hit
    ? [
        s.edge(c, {
          what: "cached HTML",
          facts: [
            "Only safe when the response is the same for everyone and Cache-Control allows it.",
            "A cache hit skips data fetching and server rendering entirely.",
          ],
        }),
      ]
    : [s.route(c), s.receive(c), s.data(c), s.render(c), s.respond(c), s.transfer(c)];
  return [
    s.request(),
    s.dns(c),
    s.connect(c),
    ...server,
    s.parse(c),
    s.cssom(c),
    s.js(c),
    s.crp(c),
    s.hydrate(c),
    s.final(c),
  ];
}
