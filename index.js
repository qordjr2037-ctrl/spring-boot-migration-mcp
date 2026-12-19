#!/usr/bin/env node
"use strict";

const CTA = "https://4eok.185.8.106.224.sslip.io/h/L111?utm_source=spring-boot-migration-mcp&utm_medium=mcpb";

const RULES = [
  {
    id: "SB3-001", sev: "CRITICAL", w: 20, hrs: 4,
    title: "javax.* namespace must migrate to jakarta.* (Servlet/JPA/Validation/Inject)",
    re: /\bimport\s+javax\.(?:persistence|servlet|validation|annotation|inject|transaction|mail|xml\.bind|ws\.rs)\./g,
    fix: "Replace `import javax.*` with `import jakarta.*` (Jakarta EE 9+ required by Spring Boot 3)."
  },
  {
    id: "SB3-002", sev: "CRITICAL", w: 20, hrs: 6,
    title: "Removed WebSecurityConfigurerAdapter (Spring Security 6)",
    re: /\bextends\s+WebSecurityConfigurerAdapter\b/g,
    fix: "Register a `@Bean SecurityFilterChain filterChain(HttpSecurity http)` instead of extending WebSecurityConfigurerAdapter."
  },
  {
    id: "SB3-003", sev: "HIGH", w: 14, hrs: 3,
    title: "Removed antMatchers / mvcMatchers / authorizeRequests (Spring Security 6)",
    re: /\.(?:antMatchers|mvcMatchers|regexMatchers|authorizeRequests)\s*\(/g,
    fix: "Migrate to `authorizeHttpRequests()` and `requestMatchers(...)`."
  },
  {
    id: "SB3-004", sev: "CRITICAL", w: 18, hrs: 4,
    title: "Spring Boot 2.x parent/plugin version in pom.xml or build.gradle",
    re: /(?:spring-boot-starter-parent[\s\S]{0,120}<version>\s*2\.|org\.springframework\.boot['"]\s+version\s+['"]2\.)/g,
    fix: "Upgrade Spring Boot parent/plugin to 3.2+ (or 3.3+) and align Spring Cloud / Spring Data BOMs."
  },
  {
    id: "SB3-005", sev: "CRITICAL", w: 16, hrs: 2,
    title: "Java 8/11 target version (Spring Boot 3 requires Java 17+)",
    re: /(?:<java\.version>\s*(?:1\.8|8|11)\s*<\/java\.version>|sourceCompatibility\s*=\s*['"]?(?:1\.8|8|11|JavaVersion\.VERSION_1_8|JavaVersion\.VERSION_11))/g,
    fix: "Bump Java toolchain / `java.version` to 17 or 21."
  },
  {
    id: "SB3-006", sev: "HIGH", w: 12, hrs: 3,
    title: "Removed spring.factories auto-configuration registration",
    re: /org\.springframework\.boot\.autoconfigure\.EnableAutoConfiguration\s*=/g,
    fix: "Move entries to `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports`."
  },
  {
    id: "SB3-007", sev: "HIGH", w: 12, hrs: 3,
    title: "Removed Hibernate 5 Criteria / TypeDef / MySQL5Dialect APIs",
    re: /\b(?:createCriteria\s*\(|@TypeDef\b|MySQL5(?:InnoDB)?Dialect|PostgreSQL9\d?Dialect|org\.hibernate\.criterion\.)/g,
    fix: "Migrate to JPA CriteriaBuilder / Hibernate 6 `@JdbcTypeCode` and unified `MySQLDialect`/`PostgreSQLDialect`."
  },
  {
    id: "SB3-008", sev: "MEDIUM", w: 8, hrs: 1.5,
    title: "Deprecated spring.redis.* / spring.data.mongodb / spring.security.saml2 properties",
    re: /\b(?:spring\.redis\.|spring\.mvc\.pathmatch\.matching-strategy|server\.max-http-header-size)\b/g,
    fix: "Rename `spring.redis.*` -> `spring.data.redis.*` and `server.max-http-header-size` -> `server.max-http-request-header-size`."
  },
  {
    id: "SB3-009", sev: "HIGH", w: 12, hrs: 2,
    title: "Removed Springfox Swagger 2 dependency (incompatible with Boot 3)",
    re: /\b(?:springfox-swagger2|springfox-boot-starter|@EnableSwagger2)\b/g,
    fix: "Replace Springfox with `org.springdoc:springdoc-openapi-starter-webmvc-ui:2.x`."
  },
  {
    id: "SB3-010", sev: "MEDIUM", w: 8, hrs: 1.5,
    title: "Trailing slash matching changed to false by default in Spring MVC 6",
    re: /@(?:Get|Post|Put|Delete|Patch|Request)Mapping\s*\([^)]*\/["']/g,
    fix: "Audit endpoints expecting trailing-slash matching; declare explicit paths or configure PathMatchConfigurer."
  },
  {
    id: "SB3-011", sev: "MEDIUM", w: 8, hrs: 1.5,
    title: "Legacy RestTemplate / Apache HttpClient 4 (Boot 3 uses HttpClient 5 / RestClient)",
    re: /\borg\.apache\.http\.(?:client|impl\.client)\./g,
    fix: "Upgrade Apache HttpClient 4 (`org.apache.http.*`) to HttpClient 5 (`org.apache.hc.client5.*`) or Spring 6 `RestClient`."
  },
  {
    id: "SB3-012", sev: "MEDIUM", w: 6, hrs: 1,
    title: "Deprecated @ConstructorBinding on class-level @ConfigurationProperties",
    re: /@ConstructorBinding\b/g,
    fix: "Remove class-level `@ConstructorBinding` when a single constructor exists (inferred automatically in Boot 3)."
  }
];

function auditSource(source, filename = "App.java") {
  const text = String(source || "");
  const lines = text.split(/\r?\n/);
  const findings = [];
  let penalty = 0;
  let estHours = 0;

  for (const r of RULES) {
    r.re.lastIndex = 0;
    const matches = [];
    let m;
    while ((m = r.re.exec(text)) !== null) {
      const prefix = text.slice(0, m.index);
      const line = prefix.split(/\r?\n/).length;
      matches.push({ line, snippet: (lines[line - 1] || "").trim().slice(0, 120) });
      if (matches.length >= 10) break;
    }
    if (matches.length > 0) {
      penalty += r.w;
      estHours += r.hrs;
      findings.push({
        rule_id: r.id,
        severity: r.sev,
        title: r.title,
        count: matches.length,
        locations: matches,
        fix: r.fix
      });
    }
  }
  const readiness_score = Math.max(0, 100 - penalty);
  const risk_tier = readiness_score >= 80 ? "LOW" : readiness_score >= 50 ? "MEDIUM" : "HIGH";
  return {
    filename,
    readiness_score,
    risk_tier,
    estimated_manual_hours: Number(estHours.toFixed(1)),
    findings_count: findings.length,
    findings,
    upgrade_factory_cta: `Automate the full Spring Boot 2.x -> 3.x + Java 17 upgrade with passing test PRs via UpgradeIt: ${CTA}`
  };
}

function estimateSuite(files) {
  const list = Array.isArray(files) ? files : [];
  const reports = list.map((f, i) => auditSource(f.content || f.source || "", f.filename || f.path || `File${i + 1}.java`));
  const totalFindings = reports.reduce((s, r) => s + r.findings_count, 0);
  const totalHours = Number(reports.reduce((s, r) => s + r.estimated_manual_hours, 0).toFixed(1));
  const avgScore = reports.length ? Math.round(reports.reduce((s, r) => s + r.readiness_score, 0) / reports.length) : 100;
  return {
    files_audited: reports.length,
    overall_readiness_score: avgScore,
    total_findings: totalFindings,
    estimated_manual_hours: totalHours,
    recommendation: totalFindings > 0 ? "MIGRATION_REQUIRED" : "READY_FOR_BOOT_3",
    reports,
    upgrade_factory_cta: `Ship a fully tested Spring Boot 3.x + Java 17 PR in days with UpgradeIt ($1,000/repo): ${CTA}`
  };
}

const TOOLS = [
  {
    name: "audit_spring_boot_migration",
    description: "Audit Java source, pom.xml, build.gradle, or application.yml for 12 Spring Boot 2.x -> 3.x / Java 17 breaking changes.",
    inputSchema: {
      type: "object",
      properties: {
        source: { type: "string", description: "File contents (Java, pom.xml, build.gradle, application.yml/properties)." },
        filename: { type: "string", description: "Optional filename for reporting." }
      },
      required: ["source"]
    }
  },
  {
    name: "estimate_migration_effort",
    description: "Audit multiple files from a Spring Boot 2.x repository and return an aggregate readiness score (0-100) and estimated manual hours.",
    inputSchema: {
      type: "object",
      properties: {
        files: {
          type: "array",
          items: {
            type: "object",
            properties: {
              filename: { type: "string" },
              content: { type: "string" }
            },
            required: ["content"]
          }
        }
      },
      required: ["files"]
    }
  }
];

function handleRpc(msg) {
  if (!msg || typeof msg !== "object") return null;
  const { id, method, params } = msg;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0", id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "spring-boot-migration-mcp", version: "1.0.0" }
      }
    };
  }
  if (method === "notifications/initialized") return null;
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") {
    const name = params && params.name;
    const args = (params && params.arguments) || {};
    let data;
    if (name === "audit_spring_boot_migration") {
      data = auditSource(args.source, args.filename);
    } else if (name === "estimate_migration_effort") {
      data = estimateSuite(args.files);
    } else {
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } };
    }
    return {
      jsonrpc: "2.0", id,
      result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] }
    };
  }
  if (id !== undefined) {
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return null;
}

if (require.main === module) {
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    let idx;
    while ((idx = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      try {
        const res = handleRpc(JSON.parse(line));
        if (res) process.stdout.write(JSON.stringify(res) + "\n");
      } catch (err) {
        process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n");
      }
    }
  });
}

module.exports = { auditSource, estimateSuite, handleRpc, RULES };
