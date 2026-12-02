# The `track` component of vps.yaml: server.mjs (no dependencies) on distroless Node 26.13.1,
# the version the host runs it with today. Non-root (65532), no shell, read-only root.
# vps.yaml sets HOST=0.0.0.0 and OTLP_GRPC_ENDPOINT: pods reach SigNoz's ingester on gRPC only.
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:5f46f0ce52c5477bbaeac229bfdd7da50c9a285063f2b72c2ef20c8c9d36cbf5
WORKDIR /app
COPY server.mjs /app/server.mjs
USER 65532
EXPOSE 8787
CMD ["/app/server.mjs"]
