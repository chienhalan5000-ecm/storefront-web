FROM node:26.15.1-trixie-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY tsconfig.json next.config.ts ./
COPY src src
RUN npm run build

# Node.js without shell and package manager.
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:1999add58ac3e8267655ac284abb7a518edd4bc39c2d41fa77beb50844421661
WORKDIR /app
COPY --from=build /app/.next/standalone ./
USER 10001:10001
# HOSTNAME: Docker sets it to the container id, and Next.js would listen on that one address only.
# NEXT_OTEL_FETCH_DISABLED: src/bff.ts makes the span of a call; the one of Next.js would put the full URL in its name.
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=8080 NEXT_TELEMETRY_DISABLED=1 NEXT_OTEL_FETCH_DISABLED=1
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s --start-interval=1s \
  CMD ["/nodejs/bin/node", "-e", "require('http').get('http://127.0.0.1:8080/healthz', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"]
# Without the percentage the heap may grow past the memory limit of the container, which then kills the process.
CMD ["--max-old-space-size-percentage=60", "--import", "./json-console.ts", "server.js"]
