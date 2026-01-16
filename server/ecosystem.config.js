module.exports = {
  apps: [
    {
      name: "image-processor-server",
      script: "./server.js",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
