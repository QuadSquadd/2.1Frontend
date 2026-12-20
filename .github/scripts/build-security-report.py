import argparse
import html
import json
import os
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path


SEVERITY_ORDER = [
    "Critical",
    "High",
    "Medium",
    "Low",
    "Error",
    "Warning",
    "Info",
    "Unknown",
]


def text(value):
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        return json.dumps(value, ensure_ascii=False, indent=2)
    return str(value)


def escaped(value):
    return html.escape(text(value), quote=True)


def locate_report(root, name):
    return next(root.rglob(name), None) if root.exists() else None


def read_report(path):
    if path is None:
        return None, "No report artifact was uploaded for this scanner."
    try:
        return json.loads(path.read_text(encoding="utf-8")), None
    except (OSError, json.JSONDecodeError) as error:
        return None, f"Could not read report: {error}"


def severity(value):
    normalized = text(value).strip().upper()
    normalized = normalized.split(" ", 1)[0].split("(", 1)[0]
    if normalized in {"CRITICAL", "HIGH", "MEDIUM", "MODERATE", "LOW"}:
        return {
            "MODERATE": "Medium",
            "CRITICAL": "Critical",
            "HIGH": "High",
            "MEDIUM": "Medium",
            "LOW": "Low",
        }[normalized]
    if normalized in {"ERROR", "WARNING", "WARN", "INFO", "INFORMATIONAL"}:
        return {
            "ERROR": "Error",
            "WARNING": "Warning",
            "WARN": "Warning",
            "INFO": "Info",
            "INFORMATIONAL": "Info",
        }[normalized]
    return "Unknown"


def make_finding(title, risk, identifier="", location="", description="", evidence="", count=1):
    return {
        "title": text(title) or "Unspecified finding",
        "severity": severity(risk),
        "identifier": text(identifier),
        "location": text(location),
        "description": text(description),
        "evidence": text(evidence),
        "count": count,
    }


def semgrep_findings(report):
    findings = []
    for result in report.get("results", []):
        extra = result.get("extra", {})
        metadata = extra.get("metadata", {})
        start = result.get("start", {})
        path = result.get("path", "")
        line = start.get("line")
        location = f"{path}:{line}" if line else path
        details = extra.get("message", "")
        if metadata.get("category"):
            details += f"\nCategory: {metadata['category']}"
        if metadata.get("confidence"):
            details += f"\nConfidence: {metadata['confidence']}"
        findings.append(
            make_finding(
                result.get("check_id", "Semgrep finding"),
                extra.get("severity", metadata.get("severity")),
                result.get("check_id", ""),
                location,
                details,
                metadata.get("technology", ""),
            )
        )
    return findings


def osv_findings(report):
    findings = []
    for result in report.get("results", []):
        for package_result in result.get("packages", []):
            package = package_result.get("package", {})
            package_name = f"{package.get('name', 'Unknown package')}@{package.get('version', '?')}"
            source = result.get("source", {}).get("path", "")
            for vulnerability in package_result.get("vulnerabilities", []):
                aliases = ", ".join(vulnerability.get("aliases", []))
                affected = vulnerability.get("affected", [])
                fixes = []
                for item in affected:
                    for version_range in item.get("ranges", []):
                        for event in version_range.get("events", []):
                            if event.get("fixed"):
                                fixes.append(event["fixed"])
                details = vulnerability.get("summary") or vulnerability.get("details", "")
                if fixes:
                    details += f"\nFixed in: {', '.join(sorted(set(fixes)))}"
                findings.append(
                    make_finding(
                        vulnerability.get("summary") or vulnerability.get("id", "Dependency vulnerability"),
                        vulnerability.get("database_specific", {}).get("severity"),
                        vulnerability.get("id", ""),
                        f"{package_name} ({source})",
                        details,
                        f"Aliases: {aliases}" if aliases else "",
                    )
                )
    return findings


def gitleaks_findings(report):
    findings = []
    for run in report.get("runs", []):
        rules = {
            rule.get("id"): rule
            for rule in run.get("tool", {}).get("driver", {}).get("rules", [])
        }
        for result in run.get("results", []):
            rule_id = result.get("ruleId", "Secret detected")
            rule = rules.get(rule_id, {})
            location = ""
            locations = result.get("locations", [])
            if locations:
                physical = locations[0].get("physicalLocation", {})
                artifact = physical.get("artifactLocation", {}).get("uri", "")
                line = physical.get("region", {}).get("startLine")
                location = f"{artifact}:{line}" if line else artifact
            findings.append(
                make_finding(
                    rule.get("shortDescription", {}).get("text", rule_id),
                    result.get("level", "error"),
                    rule_id,
                    location,
                    result.get("message", {}).get("text", "Potential secret detected. Secret value is intentionally omitted."),
                )
            )
    return findings


def zap_findings(report):
    findings = []
    sites = report.get("site", [])
    if isinstance(sites, dict):
        sites = [sites]
    for site in sites:
        for alert in site.get("alerts", []):
            instances = alert.get("instances", [])
            instance_lines = []
            for instance in instances:
                parts = [
                    instance.get("method", ""),
                    instance.get("uri", ""),
                    f"parameter: {instance['param']}" if instance.get("param") else "",
                    f"evidence: {instance['evidence']}" if instance.get("evidence") else "",
                ]
                instance_lines.append(" | ".join(part for part in parts if part))
            cwe = alert.get("cweid")
            reference = f"CWE-{cwe}" if cwe not in (None, "", "-1") else ""
            findings.append(
                make_finding(
                    alert.get("alert", "ZAP alert"),
                    alert.get("riskdesc", alert.get("risk", "Unknown")),
                    alert.get("pluginid", ""),
                    site.get("@name", site.get("name", "")),
                    alert.get("desc", ""),
                    "\n".join(
                        part
                        for part in [
                            reference,
                            f"Solution: {alert['solution']}" if alert.get("solution") else "",
                            f"Instances ({len(instances)}):\n" + "\n".join(instance_lines) if instances else "No instance details supplied.",
                        ]
                        if part
                    ),
                    max(len(instances), 1),
                )
            )
    return findings


def load_scanner(root, label, job_status, filename, parser):
    path = locate_report(root, filename)
    report, error = read_report(path)
    findings = parser(report) if report is not None else []
    return {
        "label": label,
        "job_status": job_status,
        "path": str(path.relative_to(root)) if path else "",
        "error": error,
        "findings": findings,
    }


def render_finding(finding):
    details = []
    for label, value in [
        ("Location", finding["location"]),
        ("Description", finding["description"]),
        ("Additional details", finding["evidence"]),
    ]:
        if value:
            details.append(f"<p><strong>{escaped(label)}:</strong></p><pre>{escaped(value)}</pre>")
    identifier = f" <span class=\"identifier\">{escaped(finding['identifier'])}</span>" if finding["identifier"] else ""
    count = f" <span class=\"instance-count\">{finding['count']} instance(s)</span>" if finding["count"] > 1 else ""
    return (
        f"<details class=\"finding\"><summary><span class=\"severity {finding['severity'].lower()}\">"
        f"{escaped(finding['severity'])}</span> {escaped(finding['title'])}{identifier}{count}</summary>"
        f"{''.join(details) or '<p>No additional details were provided by the scanner.</p>'}</details>"
    )


def render_scanner(scanner):
    findings = scanner["findings"]
    status_text = "Report available" if scanner["path"] else "Report unavailable"
    if scanner["job_status"] and scanner["job_status"] != "success":
        status_text += f" - job {scanner['job_status']}"
    if scanner["error"] and scanner["path"]:
        status_text = "Report could not be parsed"
    summary = f"{len(findings)} finding(s)"
    if scanner["error"] and scanner["path"]:
        content = f"<p class=\"error\">{escaped(scanner['error'])}</p>"
    elif findings:
        content = "".join(render_finding(item) for item in findings)
    elif scanner["path"]:
        content = '<p class="clean">No findings were reported by this scanner.</p>'
    else:
        content = f'<p class="muted">No report is available. {escaped(scanner["error"] or "The scan may have failed before producing one.")}</p>'
    return (
        f"<section class=\"scanner\"><div class=\"scanner-heading\"><h2>{escaped(scanner['label'])}</h2>"
        f"<span class=\"status\">{escaped(status_text)}</span><span class=\"summary\">{escaped(summary)}</span></div>"
        f"{content}</section>"
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--artifacts", type=Path, default=Path("artifacts"))
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--dast-file", required=True)
    parser.add_argument("--dast-label", required=True)
    args = parser.parse_args()

    root = args.artifacts.resolve()
    scanners = [
        load_scanner(root, "SAST - Semgrep", os.getenv("SAST_STATUS", ""), "semgrep-report.json", semgrep_findings),
        load_scanner(root, "SCA - OSV-Scanner", os.getenv("SCA_STATUS", ""), "osv-report.json", osv_findings),
        load_scanner(root, "Secrets - Gitleaks", os.getenv("SECRET_SCAN_STATUS", ""), "gitleaks-report.sarif", gitleaks_findings),
        load_scanner(root, args.dast_label, os.getenv("DAST_STATUS", ""), args.dast_file, zap_findings),
    ]

    severity_counts = Counter()
    total = 0
    for scanner in scanners:
        for finding in scanner["findings"]:
            severity_counts[finding["severity"]] += finding["count"]
            total += finding["count"]
    count_cards = "".join(
        f'<div class="count-card"><strong>{severity_counts[name]}</strong><span>{escaped(name)}</span></div>'
        for name in SEVERITY_ORDER
        if severity_counts[name]
    )
    if not count_cards:
        count_cards = '<div class="count-card"><strong>0</strong><span>Findings</span></div>'

    report_title = args.output.stem.replace("-", " ").title()
    generated = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    commit = os.getenv("GITHUB_SHA", "local")
    branch = os.getenv("GITHUB_BASE_REF", "local")
    report = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escaped(report_title)}</title>
<style>
:root {{ color-scheme: light; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #172033; background: #f4f6fa; }}
body {{ margin: 0; }} main {{ max-width: 1100px; margin: 0 auto; padding: 32px 20px 60px; }}
h1 {{ margin-bottom: 6px; }} h2 {{ margin: 0; font-size: 1.2rem; }}
.meta, .muted {{ color: #5b6578; }} .counts {{ display: flex; flex-wrap: wrap; gap: 10px; margin: 24px 0; }}
.count-card {{ display: grid; min-width: 88px; padding: 12px 16px; border: 1px solid #dce1ea; border-radius: 10px; background: white; }}
.count-card strong {{ font-size: 1.5rem; }} .count-card span {{ color: #5b6578; }}
.scanner {{ margin: 18px 0; padding: 20px; border: 1px solid #dce1ea; border-radius: 12px; background: white; }}
.scanner-heading {{ display: flex; flex-wrap: wrap; align-items: baseline; gap: 12px; margin-bottom: 14px; }}
.status, .summary {{ color: #5b6578; font-size: .9rem; }} .finding {{ border-top: 1px solid #e8ebf0; padding: 12px 0; }}
.finding summary {{ cursor: pointer; font-weight: 600; }} .severity {{ display: inline-block; margin-right: 7px; padding: 3px 8px; border-radius: 20px; font-size: .78rem; }}
.critical, .high {{ color: #8d1010; background: #fee2e2; }} .medium, .warning {{ color: #804b00; background: #fff1c2; }}
.low, .info {{ color: #174e7a; background: #dceeff; }} .error {{ color: #8d1010; }} .unknown {{ color: #374151; background: #e5e7eb; }}
.identifier, .instance-count {{ color: #5b6578; font-size: .85rem; font-weight: 400; }}
pre {{ overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; padding: 12px; border-radius: 7px; background: #f4f6fa; font: .9rem/1.45 ui-monospace, SFMono-Regular, Consolas, monospace; }}
.clean {{ color: #17633a; }} footer {{ margin-top: 28px; color: #5b6578; font-size: .85rem; }}
</style>
</head>
<body><main>
<h1>{escaped(report_title)}</h1>
<p class="meta">Security scans only - branch {escaped(branch)} - commit {escaped(commit)} - generated {escaped(generated)}</p>
<div class="counts"><div class="count-card"><strong>{total}</strong><span>Total findings / instances</span></div>{count_cards}</div>
{''.join(render_scanner(scanner) for scanner in scanners)}
<footer>Generated from this GitHub Actions run. Missing reports are shown explicitly; they do not mean a scan passed.</footer>
</main></body></html>"""

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(report, encoding="utf-8")
    print(f"Wrote {args.output} with {total} finding(s).")


if __name__ == "__main__":
    main()
