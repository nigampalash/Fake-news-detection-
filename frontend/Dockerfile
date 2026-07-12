FROM node:18-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

# Build next application
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Change permissions to non-root default node user
RUN chown -R node:node /app

USER node

EXPOSE 3000

CMD ["npm", "run", "start"]
