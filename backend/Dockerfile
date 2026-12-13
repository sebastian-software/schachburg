FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY api.ts handler.ts server.ts model.js ./
ENV HOST=0.0.0.0
USER node
EXPOSE 8080
CMD ["node","server.ts"]
