import { createJourneyHandler } from '../src/app.mjs';

export default createJourneyHandler({
  cultureUrl: process.env.CULTURE_API_URL,
  senandikaUrl: process.env.SENANDIKA_API_URL,
  nexUrl: process.env.NEX_API_URL,
  senandikaApiKey: process.env.SENANDIKA_API_KEY,
  nexApiKey: process.env.NEX_API_KEY,
  webOrigin: process.env.WEB_ORIGIN,
});
