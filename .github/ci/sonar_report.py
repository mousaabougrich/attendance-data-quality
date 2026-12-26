"""Keep reviewable results after the runner's temporary SonarQube shuts down."""
import json
import os
from pathlib import Path
from urllib.request import Request, urlopen


def get(path):
    request = Request(os.environ["SONAR_HOST_URL"] + "/api/" + path,
                      headers={"Authorization": "Bearer " + os.environ["SONAR_TOKEN"]})
    with urlopen(request, timeout=30) as response:
        return json.load(response)


report = Path("quality-report")
report.mkdir(exist_ok=True)
files = get("measures/component_tree?component=mousaaid&qualifiers=FIL&ps=500"
            "&metricKeys=duplicated_lines,duplicated_lines_density")
duplicates = {}
for component in files["components"]:
    values = {item["metric"]: item.get("value", "0") for item in component.get("measures", [])}
    if int(values.get("duplicated_lines", "0")):
        duplicates[component["path"]] = values
gate = get("qualitygates/project_status?projectKey=mousaaid")["projectStatus"]
metrics = get("measures/component?component=mousaaid&metricKeys=ncloc,duplicated_lines_density,coverage")
measures = {item["metric"]: item["value"] for item in metrics["component"]["measures"]}
findings = []
for page in range(1, 21):
    batch = get(f"issues/search?componentKeys=mousaaid&resolved=false&ps=500&p={page}")
    findings.extend(batch["issues"])
    if len(findings) >= batch["paging"]["total"]:
        break
else:
    raise SystemExit("Issue count exceeds the server pagination limit")
blockers = [issue for issue in findings if issue.get("severity") == "BLOCKER"
            or any(i["severity"] == "BLOCKER" for i in issue.get("impacts", []))]
(report / "sonar.json").write_text(json.dumps(
    {"gate": gate, "metrics": measures, "issues": findings, "duplication": duplicates},
    indent=2), encoding="utf-8")
print(f"Gate {gate['status']}, {measures['ncloc']} lines, {len(findings)} findings, "
      f"{len(blockers)} blockers, duplication {measures.get('duplicated_lines_density', 'unknown')}%")
with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
    print("## SonarQube Community Build", file=summary)
    print(f"Gate **{gate['status']}** · {len(findings)} open findings · {len(blockers)} blockers\n", file=summary)
    print(f"Lines analyzed {measures['ncloc']} · Duplication {measures.get('duplicated_lines_density', 'unknown')}%\n", file=summary)
    print("Download quality-report for file paths, line numbers, rules and messages.", file=summary)
if blockers or gate["status"] != "OK" or int(measures["ncloc"]) == 0:
    raise SystemExit("SonarQube quality check failed")
