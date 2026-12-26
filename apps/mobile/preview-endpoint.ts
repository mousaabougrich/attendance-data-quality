// The token-free PC preview is restricted to the development server's own LAN IP.
// Release builds never send a photo through this development transport.
export function previewEndpoint(bundleUrl: string | undefined, development: boolean): string {
  if (!development || !bundleUrl) throw Error('Local development preview unavailable');
  const bundle = new URL(bundleUrl);
  const [a, b] = bundle.hostname.split('.').map(Number);
  const local = a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
  if (!local || !/^\d+\.\d+\.\d+\.\d+$/.test(bundle.hostname) ||
      !['https:', 'http:'].includes(bundle.protocol) || bundle.username || bundle.password) {
    throw Error('Use a private LAN development server');
  }
  const endpoint = new URL('/extract', bundle);
  endpoint.port = '8082';
  return endpoint.href;
}
