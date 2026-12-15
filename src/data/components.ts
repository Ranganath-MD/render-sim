export interface ComponentInfo { name: string; role: string; input: string; output: string; steps: string[]; stages: string[] }

const c = (name: string, role: string, input: string, output: string, stages: string[], steps: string[]): ComponentInfo => ({ name, role, input, output, stages, steps })

export const EXTRA: Record<string, ComponentInfo> = {}
export const COMPONENTS: Record<string, ComponentInfo> = {
  browser: c('Browser', 'Requests the page, renders it and runs its scripts.', 'URL', 'Pixels and interaction', ['request', 'transfer', 'crp', 'final'], ['Network process handles connections', 'Renderer process parses, styles and paints', 'JavaScript engine runs scripts']),
  dns: c('DNS resolver', 'Finds the IP address for a hostname.', 'shop.example.com', '203.0.113.10', ['dns'], ['Check its own cache', 'Ask root, then .com, then the authoritative server', 'Cache the answer for its TTL']),
  cdn: c('CDN edge', 'A server close to the user that can cache and forward.', 'HTTP request', 'Cached or forwarded response', ['connect', 'route', 'transfer'], ['Terminate TLS', 'Look up the cache key', 'On a miss, fetch from origin', 'Obey Cache-Control when storing']),
  lb: c('Load balancer', 'Chooses which application server gets each request.', 'Request', 'Request sent to one healthy server', ['route'], ['Skip unhealthy servers', 'Apply a policy such as least connections', 'Forward the request']),
  proxy: c('Reverse proxy', 'Front door to the application process.', 'Forwarded request', 'Local request to the app', ['route'], ['Buffer and normalise the request', 'Add forwarding headers', 'Optionally compress responses']),
  server: c('Application server', 'Runs your framework and React’s server renderer.', 'HTTP request', 'HTML response', ['route', 'receive', 'data', 'render', 'respond'], ['Parse and route', 'Run middleware and authentication', 'Fetch data', 'Render components to HTML', 'Send the response']),
  database: c('Database', 'Stores the product and stock records.', 'SQL query', 'Rows', ['data'], ['Parse and plan the query', 'Read indexes and pages', 'Return rows']),
  cache: c('Data cache', 'Keeps recent results in memory.', 'Key product:42', 'Hit or miss', ['data'], ['Look up the key', 'Miss: the database is queried', 'Store the result with a TTL']),
  api: c('External API', 'A service you do not control, here reviews and pricing.', 'HTTPS request', 'JSON', ['data'], ['Receives the call', 'Responds over the network', 'Usually the slowest dependency']),
  react: c('React', 'Turns components into a description of UI, then into HTML or DOM updates.', 'Components and props', 'React elements', ['render', 'hydrate'], ['Server: elements are serialised to HTML', 'Client: hydrateRoot() adopts existing DOM', 'Later: state changes update only what differs']),
  html: c('HTML document', 'The text the server sends. It is not the DOM.', 'Serialised elements', 'Bytes on the wire', ['render', 'respond', 'transfer', 'parse'], ['Built as a string on the server', 'Sent as the response body', 'Parsed into the DOM by the browser']),
  parser: c('HTML parser', 'Tokenises markup and builds the tree.', 'Characters', 'DOM nodes', ['parse'], ['Decode bytes using the charset', 'Emit start tag, text and end tag tokens', 'Attach nodes using a stack of open elements']),
  dom: c('DOM tree', 'Live object tree representing the document.', 'Tokens', 'Nodes scripts can change', ['parse', 'cssom', 'crp', 'hydrate'], ['Each element becomes a node', 'Nodes are linked parent to child', 'Exists only in the browser']),
  cssom: c('CSSOM', 'Object model of the stylesheets.', 'CSS text', 'Rules used for computed style', ['cssom', 'crp'], ['Parse rules', 'Resolve the cascade and specificity', 'Compute styles for each element']),
  jsengine: c('JavaScript engine', 'Parses, compiles and runs scripts on the main thread.', 'Source text', 'Executed program', ['js', 'hydrate'], ['Parse to a syntax tree', 'Compile to bytecode', 'Execute; hot code may be optimised']),
  rendertree: c('Render tree', 'Only what will be drawn, with computed styles.', 'DOM + CSSOM', 'Styled visible boxes', ['crp'], ['Skip head and display:none', 'Attach computed style', 'Add anonymous boxes where needed']),
  layout: c('Layout engine', 'Works out where every box goes.', 'Render tree + viewport', 'Coordinates and sizes', ['crp'], ['Resolve widths from the containing block', 'Stack content to find heights', 'Apply margins, borders and padding']),
  paint: c('Paint', 'Records drawing commands in the right order.', 'Laid-out boxes', 'Display list', ['crp'], ['Backgrounds and borders', 'Text and images', 'Shadows and outlines']),
  raster: c('Rasterizer', 'Turns drawing commands into pixels, usually in tiles.', 'Display list', 'Bitmaps', ['crp'], ['Split layers into tiles', 'Prioritise visible tiles', 'Often runs off the main thread']),
  compositor: c('Compositor', 'Combines layers into the final frame.', 'Rastered layers', 'Frame', ['crp', 'final'], ['Position each layer', 'Apply transforms and opacity', 'Hand the frame to the display']),
  storage: c('Origin storage', 'Where the finished files live before an edge copies them.', 'Edge request', 'The file', ['edge'], ['Receives a fetch from the edge on a miss', 'Returns the file once', 'The edge keeps a copy']),
  builder: c('Build machine', 'Runs your code once, ahead of time, and writes files.', 'Source code + data', 'Static files', ['build', 'deploy'], ['Fetch data', 'Execute components', 'Write HTML and assets']),
  isrcache: c('Regenerating cache', 'Holds a page together with the time it was made.', 'Request', 'Fresh or stale page', ['fresh', 'expire', 'trigger', 'regen', 'updated'], ['Compare age with the revalidation window', 'Serve the entry', 'Allow a refresh when stale; rules vary by framework']),
  payload: c('RSC payload', 'A serialised UI tree, not HTML.', 'Server Component output', 'Elements + client references', ['payload', 'ssr', 'bundle', 'reconcile', 'navigate'], ['Plain elements and text', 'Placeholders for Client Components', 'Read by React in the browser']),
}
