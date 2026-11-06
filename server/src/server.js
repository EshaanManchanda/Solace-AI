import { createApp } from "./app.js";
import { config } from "./config.js";

const { port } = config();
createApp().listen(port, "0.0.0.0", () => console.log(`Solace API listening on :${port}`));
