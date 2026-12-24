import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Storefront } from './support.ts';

const wrong = {
  APP_ENV: 'staging-7',
  BFF_URL: 'ftp://user:not-a-secret@bff',
  OTEL_SERVICE_NAME: '',
  OTEL_EXPORTER_OTLP_ENDPOINT: 'collector',
};

for (const [name, value] of Object.entries(wrong)) {
  test(`refuses to start with a wrong ${name} and does not quote it`, async () => {
    const { code, output } = await Storefront.refuse({ [name]: value });
    assert.equal(code, 1);
    assert.match(output, new RegExp(`Wrong settings: ${name}`));
    if (value) assert.ok(!output.includes(value));
  });
}
