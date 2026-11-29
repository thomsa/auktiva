module.exports = {
  apps: [
    {
      name: "auktiva",
      script: "npm",
      args: "start",
      cwd: __dirname,
      env: {
        NODE_ENV: "production",
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "1G",
      error_file: "./logs/error.log",
      out_file: "./logs/out.log",
      log_file: "./logs/combined.log",
      time: true,
    },
    // Soketi WebSocket server for realtime features (optional)
    // NOTE: Soketi doesn't support Node.js 20+, so use Docker instead
    //
    // For production, run Soketi as a Docker container (NOT via PM2). The
    // port listens on 127.0.0.1 for the reverse proxy in front of it, and the
    // app secret comes from the environment (`-e NAME` without a value), so
    // it is not in the docker arguments that other users and logs can see:
    //   export SOKETI_DEFAULT_APP_SECRET="<SOKETI_APP_SECRET from .env>"
    //   docker run -d --name soketi --restart unless-stopped \
    //     -p 127.0.0.1:6001:6001 \
    //     -e SOKETI_HOST=0.0.0.0 \
    //     -e SOKETI_DEFAULT_APP_ID=auktiva \
    //     -e SOKETI_DEFAULT_APP_KEY=your-key \
    //     -e SOKETI_DEFAULT_APP_SECRET \
    //     -e SOKETI_DEFAULT_APP_USER_AUTHENTICATION=true \
    //     -e SOKETI_DEFAULT_APP_ENABLE_CLIENT_MESSAGES=false \
    //     quay.io/soketi/soketi:1.6.1-16-debian@sha256:713223456cf16459833f9cccef5711055e9c546bf88d910bbd817601563ef762
    //
    // `npm run setup` (the realtime wizard) prints the same command with
    // your .env values.
    //
    // Or if you have Node 18, you can use native Soketi with PM2:
    // {
    //   name: "soketi",
    //   script: "soketi",
    //   args: "start",
    //   interpreter: "/path/to/node18/bin/node",
    //   env: {
    //     SOKETI_DEFAULT_APP_ID: process.env.SOKETI_APP_ID,
    //     SOKETI_DEFAULT_APP_KEY: process.env.NEXT_PUBLIC_SOKETI_APP_KEY,
    //     SOKETI_DEFAULT_APP_SECRET: process.env.SOKETI_APP_SECRET,
    //     SOKETI_DEFAULT_APP_USER_AUTHENTICATION: "true",
    //     SOKETI_DEFAULT_APP_ENABLE_CLIENT_MESSAGES: "false",
    //     SOKETI_HOST: "127.0.0.1",
    //     SOKETI_PORT: process.env.SOKETI_PORT || "6001",
    //   },
    // },
  ],
};
