FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* .npmrc* ./
RUN npm install --production
COPY . .
EXPOSE 8080
CMD ["node","server.js"]
