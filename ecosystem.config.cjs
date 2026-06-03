module.exports = {
  apps: [
    {
      name: 'weixin-bot',
      script: 'node',
      args: '--import tsx --env-file=.env src/index.ts',
      cwd: __dirname,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 5000,
      max_memory_restart: '200M',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
