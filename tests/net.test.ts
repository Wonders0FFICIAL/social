import { describe, expect, it } from 'vitest';
import { imageToDataUri, privateIp } from '../api/_lib/imgfetch';

describe('privateIp', () => {
  it('flags internal and local ranges', () => {
    for (const ip of ['127.0.0.1', '10.0.0.5', '172.16.0.1', '172.31.255.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) {
      expect(privateIp(ip), ip).toBe(true);
    }
  });
  it('lets public addresses through', () => {
    for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700:4700::1111']) expect(privateIp(ip), ip).toBe(false);
  });
});

describe('imageToDataUri refuses before any network call', () => {
  it('rejects http, ports, IP literals, credentials and bare hosts', async () => {
    for (const u of ['http://a.com/x.png', 'https://a.com:8443/x.png', 'https://127.0.0.1/x.png', 'https://[::1]/x.png', 'https://u:p@a.com/x.png', 'https://localhost/x.png', '', 'not a url']) {
      expect(await imageToDataUri(u), u).toBe('');
    }
  });
  it('passes small data images straight through', async () => {
    const d = 'data:image/png;base64,AAAA';
    expect(await imageToDataUri(d)).toBe(d);
  });
});
