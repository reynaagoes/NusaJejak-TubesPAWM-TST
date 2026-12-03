FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
ENV NODE_ENV=production HOST=0.0.0.0 PORT=39021
USER node
EXPOSE 39021
CMD ["node", "src/server.mjs"]
