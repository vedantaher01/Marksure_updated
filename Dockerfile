FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY server.js index.html app.js style.css ./

USER node
EXPOSE 8080
CMD ["node", "server.js"]
