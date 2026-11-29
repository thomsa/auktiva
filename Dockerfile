# =============================================================================
# Auktiva Dockerfile
# Multi-stage build for optimized production image
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Dependencies
# -----------------------------------------------------------------------------
FROM node:20-alpine AS deps
WORKDIR /app

# Install dependencies needed for native modules
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package.json package-lock.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci

# -----------------------------------------------------------------------------
# Stage 2: Builder
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Public realtime settings. Next.js builds NEXT_PUBLIC_* values into the app
# and evaluates the CSP connect-src during the build, so runtime environment
# values cannot change them. Pass them with --build-arg (docker compose passes
# them from .env) and rebuild after changing them. The defaults keep realtime
# disabled. Never pass secrets as build arguments.
ARG NEXT_PUBLIC_REALTIME_DRIVER=disabled
ARG NEXT_PUBLIC_SOKETI_APP_KEY=""
ARG NEXT_PUBLIC_SOKETI_HOST=""
ARG NEXT_PUBLIC_SOKETI_PORT=""
ARG NEXT_PUBLIC_SOKETI_USE_TLS=""
ARG NEXT_PUBLIC_PUSHER_KEY=""
ARG NEXT_PUBLIC_PUSHER_CLUSTER=""
ENV NEXT_PUBLIC_REALTIME_DRIVER=$NEXT_PUBLIC_REALTIME_DRIVER \
    NEXT_PUBLIC_SOKETI_APP_KEY=$NEXT_PUBLIC_SOKETI_APP_KEY \
    NEXT_PUBLIC_SOKETI_HOST=$NEXT_PUBLIC_SOKETI_HOST \
    NEXT_PUBLIC_SOKETI_PORT=$NEXT_PUBLIC_SOKETI_PORT \
    NEXT_PUBLIC_SOKETI_USE_TLS=$NEXT_PUBLIC_SOKETI_USE_TLS \
    NEXT_PUBLIC_PUSHER_KEY=$NEXT_PUBLIC_PUSHER_KEY \
    NEXT_PUBLIC_PUSHER_CLUSTER=$NEXT_PUBLIC_PUSHER_CLUSTER

# Build the application
# Disable telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Production Runner
# -----------------------------------------------------------------------------
FROM node:20-alpine AS runner
WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

# Create directories for data persistence
RUN mkdir -p ./data ./public/uploads ./logs
RUN chown -R nextjs:nodejs ./data ./public/uploads ./logs

# Switch to non-root user
USER nextjs

# Expose port
EXPOSE 3000

# Set hostname
ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/api/health || exit 1

# Start the application
CMD ["node", "server.js"]
