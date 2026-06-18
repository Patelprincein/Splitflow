FROM node:18-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install

COPY . .

# In production we would build, but for dev we run dev server
CMD ["npm", "run", "dev", "--", "--host"]
