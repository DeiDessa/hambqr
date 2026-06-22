FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

# Garante que a pasta de uploads existe
RUN mkdir -p public/uploads logs

EXPOSE 3000

CMD ["node", "server.js"]