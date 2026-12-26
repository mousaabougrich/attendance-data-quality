import {test} from 'node:test';
import assert from 'node:assert/strict';
import {previewEndpoint} from './preview-endpoint.ts';

test('preview uses the bundle transport and host without credentials or query parameters', () => {
  for (const ip of ['10.0.4.14', '172.16.1.1', '172.31.0.8', '192.168.1.2']) {
    const url = new URL('https://' + ip + ':8081/index.bundle?platform=ios');
    assert.equal(previewEndpoint(url.href, true), 'https://' + ip + ':8082/extract');
    url.protocol = 'http:';
    assert.equal(new URL(previewEndpoint(url.href, true)).protocol, url.protocol);
    assert.throws(() => previewEndpoint(url.href, false));
  }
});

test('preview rejects external URLs, adjacent public ranges and non-network bundles', () => {
  for (const host of ['example.org','10.1.1.1.example.org','172.15.1.1','172.32.1.1',
      '192.169.1.1','169.254.169.254','10.1.1.1@example.org','user@192.168.1.2']) {
    assert.throws(() => previewEndpoint('https://' + host, true));
  }
  for (const input of [undefined, 'file:///bundle', 'ftp://10.0.0.1', 'invalid']) {
    assert.throws(() => previewEndpoint(input, true));
  }
});
