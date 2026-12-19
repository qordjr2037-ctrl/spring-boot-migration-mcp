"use strict";
const assert = require("assert");
const { auditSource, estimateSuite, handleRpc } = require("./index.js");

const sample = `
import javax.persistence.Entity;
import javax.servlet.http.HttpServletRequest;
public class SecurityConfig extends WebSecurityConfigurerAdapter {
  protected void configure(HttpSecurity http) throws Exception {
    http.authorizeRequests().antMatchers("/public/**").permitAll();
  }
}
`;
const r = auditSource(sample, "SecurityConfig.java");
assert(r.findings_count >= 3, "expected >=3 findings");
assert(r.readiness_score < 60, "expected low readiness score");
assert(r.upgrade_factory_cta.includes("/h/L111"), "expected L111 CTA");

const s = estimateSuite([{ filename: "pom.xml", content: "<java.version>11</java.version><artifactId>spring-boot-starter-parent</artifactId><version>2.7.18</version>" }, { filename: "SecurityConfig.java", content: sample }]);
assert.strictEqual(s.files_audited, 2);
assert.strictEqual(s.recommendation, "MIGRATION_REQUIRED");

const initRes = handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} });
assert.strictEqual(initRes.result.serverInfo.name, "spring-boot-migration-mcp");
const listRes = handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
assert.strictEqual(listRes.result.tools.length, 2);
const callRes = handleRpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "audit_spring_boot_migration", arguments: { source: sample } } });
assert(callRes.result.content[0].text.includes("SB3-001"));

console.log("ALL TESTS PASSED (5/5):", { findings: r.findings_count, score: r.readiness_score, suite_hours: s.estimated_manual_hours });
