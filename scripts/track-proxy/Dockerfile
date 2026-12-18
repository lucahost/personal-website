# The `track` component of vps.yaml: server.mjs (no dependencies) on distroless Node 26.13.1,
# the version the host runs it with today. Non-root (65532), no shell, read-only root.
# vps.yaml sets HOST=0.0.0.0 and OTLP_GRPC_ENDPOINT: pods reach SigNoz's ingester on gRPC only.
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:dec06edd845b7013cf2ac27e1cce712c60462b2461e78be97f3f620fd3bfb0b7
WORKDIR /app
COPY server.mjs /app/server.mjs
USER 65532
EXPOSE 8787
CMD ["/app/server.mjs"]
