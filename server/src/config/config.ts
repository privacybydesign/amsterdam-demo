import { IConfig } from '@config/index';

// The address of this site as the outside world reaches it, without a trailing slash.
const publicUrl = (value: string | undefined): string | undefined =>
    value && /^https?:\/\/[^/]/.test(value) ? value.replace(/\/+$/, '') : undefined;

const config: IConfig = {
    requestorname: 'ams-di-demo',
    irma: process.env.IRMA_SERVER_URL ?? 'http://localhost:8080',
    docroot: '../client',
    port: 8000,
    publicUrl: publicUrl(process.env.PUBLIC_URL)
};

export default config;
