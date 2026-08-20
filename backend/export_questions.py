"""Regenerate backend/questions.json from src/lib/questions.ts using bun or node.

questions.json is already shipped with this backend, so you only need to run
this if you change the TypeScript question bank.
"""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent / "frontend"
SCRIPT = ROOT / "_dump_questions.ts"
SCRIPT.write_text(
    'import { QUESTIONS } from "./src/lib/questions";\n'
    'import { writeFileSync } from "fs";\n'
    'writeFileSync("../backend/questions.json", JSON.stringify(QUESTIONS, null, 2));\n'
    'console.log("wrote", QUESTIONS.length);\n',
    encoding="utf-8",
)
try:
    for runner in (["bun", str(SCRIPT)], ["npx", "tsx", str(SCRIPT)]):
        try:
            subprocess.run(runner, cwd=ROOT, check=True)
            break
        except (FileNotFoundError, subprocess.CalledProcessError):
            continue
    else:
        sys.exit("Install bun or `npm i -g tsx` to regenerate questions.json")
finally:
    SCRIPT.unlink(missing_ok=True)
