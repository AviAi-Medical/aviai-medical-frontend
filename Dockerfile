FROM node:20-alpine

WORKDIR /app

COPY client/package*.json ./
RUN npm ci

COPY client/ ./

# Build the production bundle (VITE_* variables are baked in at this step)
RUN npx vite build

# Serve the built files; Render provides PORT
CMD ["sh", "-c", "npx vite preview --host 0.0.0.0 --port ${PORT:-3000}"]
