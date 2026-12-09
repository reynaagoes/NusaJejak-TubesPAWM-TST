import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createJourneyHandler } from './app.mjs';

const handler = createJourneyHandler({
  cultureUrl: process.env.CULTURE_API_URL,
  senandikaUrl: process.env.SENANDIKA_API_URL,
  nexUrl: process.env.NEX_API_URL,
  senandikaApiKey: process.env.SENANDIKA_API_KEY,
  nexApiKey: process.env.NEX_API_KEY,
  webOrigin: process.env.WEB_ORIGIN,
});

export default handler;

const isMain = Boolean(process.argv[1]) && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const host = process.env.HOST ?? '127.0.0.1';
  const port = Number(process.env.PORT ?? 39021);
  createServer(handler).listen(port, host, () => console.info('Journey API listening on %s:%s', host, port));
}
