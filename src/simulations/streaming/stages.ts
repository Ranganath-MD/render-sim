import type { StageDef } from '../../types/simulation'
import * as s from '../common/stages'

export default function streaming(c: s.Ctx): StageDef[] {
  const { m, p, f } = c
  const { op, span } = s
  if (m.hit) return [s.request(), s.dns(c), s.connect(c), s.edge(c, { what: 'cached HTML', facts: ['A cached response arrives complete, so there is nothing left to stream from the server.', 'Set CDN cache to Miss in Experiment to watch streaming.'] }), s.parse(c), s.cssom(c), s.js(c), s.crp(c), s.hydrate(c), s.final(c)]
  const st = (id: string, title: string, short: string, clock: [number, number], ops: StageDef['ops'], summary: string, input: string, output: string, facts: string[], extra: Partial<StageDef> = {}): StageDef =>
    ({ id, title, short, world: 'server', scene: 'stream', clock, ops, summary, input, output, facts, activeComponents: ['server', 'react', 'browser'], ...extra })
  const sent = m.ttfb - p.rtt / 2 - 5
  return [
    s.request(), s.dns(c), s.connect(c), s.route(c), s.receive(c),
    st('shell', 'The server starts rendering the shell', 'Shell', span(m.atOrigin + p.serverMs, sent), [op('call', 'renderToPipeableStream(<App />)', 1100), op('render', 'Shell components render', 2200 * f.comp), op('suspend', 'Reviews component suspends', 1300), op('fallback', 'Suspense fallback used in its place', 1200)],
      'Everything outside the Suspense boundary can be turned into HTML now.', '<App /> with a <Suspense> boundary', 'Shell HTML with a placeholder', ['Where you place Suspense boundaries decides what can be sent early.', 'Data work has started but is not finished.'], { react: true }),
    st('chunk1', 'The first chunk is sent', 'Chunk 1', span(sent, m.ttfb + p.rtt), [op('headers', '200 OK, no Content-Length', 1000), op('send', 'Chunk 1 travels', 2000 * f.net), op('parse', 'Browser parses it at once', 1400), op('paint', 'Shell is painted', 1400)],
      'The response stays open. The browser works on what it has.', 'Shell HTML', 'First paint with a placeholder', ['HTTP/1.1 uses chunked transfer; HTTP/2 and 3 use data frames.', 'The status code is already sent, so later errors cannot change it.'], { world: 'infra' }),
    st('wait', 'Suspended content waits for data', 'Suspend', span(sent, sent + m.dataMs), [op('query', 'Data still loading', 3600 * f.db), op('open', 'Connection held open', 3600 * f.db, [])],
      'The browser is already useful while the slow data is on its way.', 'Pending promise', 'Nothing sent yet', ['A buffered server render would have shown a blank page during this time.']),
    st('chunk2', 'The rest arrives in a second chunk', 'Chunk 2', span(sent + m.dataMs, m.htmlDone), [op('resolve', 'Data resolves', 900), op('render', 'Reviews render to HTML', 1600 * f.comp), op('send', 'Chunk 2 travels', 2000 * f.net), op('close', 'Response ends', 700)],
      'React sends the finished markup with a small inline script.', 'Resolved data', 'Hidden HTML segment + swap script', ['Chunks arrive in the order they finish, not their order on the page.']),
    st('reveal', 'The browser reveals the content', 'Reveal', span(m.htmlDone, m.htmlDone + 8), [op('parse', 'Hidden segment parsed', 1200), op('script', 'Inline script runs', 1100), op('swap', 'Fallback replaced', 1500)],
      'The inline script moves the new HTML into the placeholder. This works before React has loaded.', 'Chunk 2', 'Complete page', ['This swap is not hydration. No handlers are attached by it.'], { world: 'browser' }),
    s.cssom(c), s.js(c),
    st('selective', 'Selective hydration', 'Hydrate', span(m.jsExec, m.interactive), [op('root', 'hydrateRoot() starts', 900), op('header', 'Header hydrates', 1500 * f.comp), op('click', 'User clicks in Reviews', 900), op('jump', 'Reviews hydrate first', 1500 * f.comp), op('rest', 'Product panel hydrates', 1500 * f.comp)],
      'Each Suspense boundary hydrates on its own, and interaction changes the order.', 'Server DOM + client JS', 'Interactive page', ['React 18+ can hydrate the boundary a user interacts with before the others.', 'A boundary whose HTML has not arrived cannot hydrate yet.', 'Hydration can start before the whole response has finished.'], { react: true, world: 'browser', activeComponents: ['react', 'dom'] }),
    s.final(c, { summary: 'First byte and first paint no longer wait for the slowest data.' }),
  ]
}
