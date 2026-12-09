import { createJourneyServer } from './app.mjs';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 39021);
const server = createJourneyServer({
  cultureUrl: process.env.CULTURE_API_URL,
  senandikaUrl: process.env.SENANDIKA_API_URL,
  nexUrl: process.env.NEX_API_URL,
  senandikaApiKey: process.env.SENANDIKA_API_KEY,
  nexApiKey: process.env.NEX_API_KEY,
  webOrigin: process.env.WEB_ORIGIN,
});
server.listen(port, host, () => console.info('Journey API listening on %s:%s', host, port));
