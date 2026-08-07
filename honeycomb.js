// tracing.js
'use strict';
const { NestInstrumentation } = require('@opentelemetry/instrumentation-nestjs-core');

const { HoneycombSDK } = require('@honeycombio/opentelemetry-node');

const {
  getNodeAutoInstrumentations,
} = require('@opentelemetry/auto-instrumentations-node');

const sdk = new HoneycombSDK({
    apiKey: process.env.HONEYCOMB_API_KEY,
    serviceName: process.env.OTEL_SERVICE_NAME,
    instrumentations: [
        getNodeAutoInstrumentations({
            // we recommend disabling fs autoinstrumentation since it can be noisy
            // and expensive during startup
            '@opentelemetry/instrumentation-fs': {
                enabled: false,
            },
        }),
        new NestInstrumentation(),
    ],
});
sdk.start();