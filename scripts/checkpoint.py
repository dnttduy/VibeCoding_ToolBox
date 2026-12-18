"""Create an atomic recovery snapshot from the canonical task queue."""
import argparse
import datetime
import json
import subprocess
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("task")
parser.add_argument("status")
parser.add_argument("note")
parser.add_argument("--build", default=None)
parser.add_argument("--unit", default=None)
parser.add_argument("--integration", default=None)
parser.add_argument("--e2e", default=None)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
base = root / ".agent"
now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")

def write(name, value):
    path = base / name
    data = value if isinstance(value, str) else json.dumps(value, ensure_ascii=False, indent=2)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(data + "\n", encoding="utf-8")
    temp.replace(path)

queue_path = base / "TASK_QUEUE.json"
queue = json.loads(queue_path.read_text()) if queue_path.exists() else []
paths = sorted((base / "checkpoints").glob("checkpoint_*.json"))
seq = int(paths[-1].stem.split("_")[-1]) + 1 if paths else 1
cp = f"CP-{seq:06}"
task = next((entry for entry in queue if entry["id"] == args.task), None)
if task is None:
    milestone = args.task.split("-", maxsplit=1)[0]
    task = {"id": args.task, "name": args.task, "agent": "main", "milestone": milestone, "priority": "high", "dependencies": [], "description": args.note, "acceptanceCriteria": [], "sourceFiles": [], "testFiles": [], "startedAt": now, "completedAt": None, "issues": []}
    queue.append(task)
task.update(status=args.status, updatedAt=now, checkpointId=cp, nextAction=args.note)
if args.status == "ACCEPTED":
    task["completedAt"] = now
write("TASK_QUEUE.json", queue)
buckets = {
    "COMPLETED": {"ACCEPTED", "IMPLEMENTED"},
    "IN_PROGRESS": {"IN_PROGRESS", "REVIEWING", "TESTING", "FIXING"},
    "PENDING": {"NOT_STARTED"},
    "BLOCKED": {"BLOCKED", "FAILED"},
}
groups = {}
for label, statuses in buckets.items():
    groups[label] = [item for item in queue if item["status"] in statuses]
    write(f"{label}_TASKS.json", groups[label])
test_path = base / "TEST_STATUS.json"
tests = json.loads(test_path.read_text()) if test_path.exists() else {}
for key in ("build", "unit", "integration", "e2e"):
    tests[key] = getattr(args, key) or tests.get(key, "NOT_EXECUTED")
write("TEST_STATUS.json", tests)
write("AGENT_STATUS.json", {"owner": "main", "lastUpdate": now, "currentTask": args.task})
def git(*arguments):
    try:
        return subprocess.run(
            ["git", "-C", str(root), *arguments], check=True, capture_output=True, text=True
        ).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return None

catalog_path = root / "apps/web/lib/generated.json"
catalog = json.loads(catalog_path.read_text(encoding="utf-8")) if catalog_path.exists() else {}
implementation_count = len(catalog.get("ready", []))

checkpoint = {
    "checkpointId": cp, "timestamp": now, "project": "DevToolBox", "version": "0.1.0",
    "milestone": task["milestone"], "currentTask": args.task,
    "completedTasks": [x["id"] for x in groups["COMPLETED"]],
    "inProgressTasks": [x["id"] for x in groups["IN_PROGRESS"]],
    "pendingTasks": [x["id"] for x in groups["PENDING"]],
    "blockedTasks": [x["id"] for x in groups["BLOCKED"]],
    "buildStatus": tests["build"], "unitTestStatus": tests["unit"],
    "integrationTestStatus": tests["integration"], "e2eTestStatus": tests["e2e"],
    "implementedTools": implementation_count, "requestedTools": 245,
    "gitCommit": git("rev-parse", "HEAD"), "gitStatus": git("status", "--short"),
    "nextAction": args.note, "resumeInstructions": "Read HANDOVER.md, PROJECT_STATUS.md and TOOL_IMPLEMENTATION_MATRIX.csv.",
}
write(f"checkpoints/checkpoint_{seq:06}.json", checkpoint)
write("CHECKPOINT.md", f"# {cp}\n\n{now}\n\n{args.task} • {args.status}\n\n{args.note}")
write("CURRENT_STATE.md", f"# Trạng thái DevToolBox\n\nPhiên bản 0.1.0 • {cp} • {now}\n\n{args.note}\n\nCông cụ đã triển khai: {implementation_count}/245. Xem PROJECT_STATUS.md để đối chiếu mức nghiệm thu.")
write("NEXT_ACTION.md", f"# Bước tiếp theo\n\n{args.note}")
history = base / "SESSION_HISTORY.md"
with history.open("a", encoding="utf-8") as stream:
    stream.write(f"- {cp} | {now} | {args.task} | {args.status} | {args.note}\n")
