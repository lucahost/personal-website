# The `track` component of vps.yaml: server.mjs (no dependencies) on distroless Node 26.13.1,
# the version the host runs it with today. Non-root (65532), no shell, read-only root.
# vps.yaml sets HOST=0.0.0.0 and OTLP_GRPC_ENDPOINT: pods reach SigNoz's ingester on gRPC only.
FROM gcr.io/distroless/nodejs26-debian13:nonroot@sha256:16c7da8df866907a5b5627e545ef57228927dcc921dbdd905c8df9ab3889d9a2
WORKDIR /app
COPY server.mjs /app/server.mjs
USER 65532
EXPOSE 8787
CMD ["/app/server.mjs"]
