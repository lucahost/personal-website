# The `track` component of vps.yaml: server.mjs (no dependencies) on distroless Node 26.13.1,
# the version the host runs it with today. Non-root (65532), no shell, read-only root.
# vps.yaml sets HOST=0.0.0.0 and OTLP_GRPC_ENDPOINT: pods reach SigNoz's ingester on gRPC only.
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:19ae39dc0e10e18958f5f2ad69e469368a4dea0bebe8f2db5f9643dcac0157d7
WORKDIR /app
COPY server.mjs /app/server.mjs
USER 65532
EXPOSE 8787
CMD ["/app/server.mjs"]
