FROM node:20-slim

WORKDIR /app

# Install vips for sharp WebP conversion
RUN apt-get update && \
    apt-get install -y --no-install-recommends build-essential python3 libvips-dev && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm install --production

COPY . .

ENV PORT=8080
ENV NODE_ENV=production

EXPOSE 8080

CMD ["node", "server.js"]
