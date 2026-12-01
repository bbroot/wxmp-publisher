module.exports = {
  apps: [
    {
      name: 'wx-relay',
      script: 'dist/relay/src/index.js',
      cwd: __dirname,
      node_args: '--env-file=.env',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '256M',
    },
  ],
};
