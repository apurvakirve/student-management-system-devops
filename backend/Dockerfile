# Use official Node.js LTS Alpine image for a lightweight production container
FROM node:22-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package manifests first to leverage Docker layer caching
COPY package.json package-lock.json ./

# Install production dependencies only
RUN npm ci --omit=dev --ignore-scripts

# Copy application source code
COPY src ./src

# Set default environment variables (override at runtime via --env-file or -e)
ENV NODE_ENV=production
ENV PORT=5000

# Expose the backend port
EXPOSE 5000

# Run as non-root user provided by the official Node.js image
USER node

# Healthcheck against the /health endpoint
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 5000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Start the application using the existing production startup script
CMD ["npm", "start"]
