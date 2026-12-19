# spring-boot-migration-mcp

[![Glama MCP Server](https://glama.ai/mcp/servers/@qordjr2037-ctrl/spring-boot-migration-mcp/badge)](https://glama.ai/mcp/servers/@qordjr2037-ctrl/spring-boot-migration-mcp)

Zero-dependency local stdio **MCP server** & **free browser auditor** that scans Java, `pom.xml`, `build.gradle`, and `application.yml` files against **12 Spring Boot 2.x → 3.x / Java 17 breaking-change rules** (`javax.* → jakarta.*`, Spring Security 6 `SecurityFilterChain`, Hibernate 6, Springfox → Springdoc, deprecated properties).

- **Free Browser Auditor (no install):** https://qordjr2037-ctrl.github.io/spring-boot-migration-mcp/
- **Official MCP Registry:** `io.github.qordjr2037-ctrl/spring-boot-migration-mcp`
- **Automated Spring Boot 3.x Upgrade PRs (UpgradeIt):** https://4eok.185.8.106.224.sslip.io/h/L111?utm_source=spring-boot-migration-mcp&utm_medium=readme

## MCP Tools

1. `audit_spring_boot_migration` — Scans a Java/Maven/Gradle/YAML file against 12 Boot 3 / Java 17 rules and outputs line-numbered fixes + readiness score (0–100).
2. `estimate_migration_effort` — Audits a batch of repository files and estimates manual migration hours and risk tier.

## Quick Install (Claude Desktop / Cursor / Windsurf)

Download the `.mcpb` bundle from [GitHub Releases](https://github.com/qordjr2037-ctrl/spring-boot-migration-mcp/releases/latest) or add to your MCP config:

```json
{
  "mcpServers": {
    "spring-boot-migration": {
      "command": "node",
      "args": ["/path/to/spring-boot-migration-mcp/index.js"]
    }
  }
}
```

## License

MIT
