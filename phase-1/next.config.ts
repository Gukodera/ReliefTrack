import type { NextConfig } from "next";
import path from "node:path";

const config: NextConfig = {
  turbopack: { root: path.resolve(__dirname) },
  agentRules: false,
  experimental: { agentUpgrade: false }
};

export default config;
