import "dotenv/config";

import { createApp, log } from "./app.js";
import { ConfigError, loadConfig } from "./config.js";

let config;
try {
  config = loadConfig();
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(`\n  Config error: ${error.message}\n`);
    process.exit(1);
  }
  throw error;
}

// 0.0.0.0 so a phone or emulator on the same network can reach it, not just this machine.
createApp(config).listen(config.port, "0.0.0.0", () => {
  log("server started", { url: `http://localhost:${config.port}` });
});
