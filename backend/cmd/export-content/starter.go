package main

import (
	"bytes"
	"context"
	"encoding/json/v2"
	"fmt"
	"os/exec"
	"regexp"
)

const callStarterExtractor = `import ast, json, sys

items = json.load(sys.stdin)
out = {}
for slug, item in items.items():
    code = item["code"]
    method = item["method"]
    tree = ast.parse(code)
    found = None
    for node in tree.body:
        if isinstance(node, ast.ClassDef) and node.name == "Solution":
            for stmt in node.body:
                if isinstance(stmt, ast.FunctionDef) and stmt.name == method:
                    found = stmt
                    break
    if found is None:
        raise RuntimeError(f"{slug}: Solution.{method} not found")
    args_src = ast.unparse(found.args)
    ret = f" -> {ast.unparse(found.returns)}" if found.returns is not None else ""
    out[slug] = f"class Solution:\n    def {method}({args_src}){ret}:\n        pass\n"
json.dump(out, sys.stdout, ensure_ascii=False)
`

type callStarterReq struct {
	Code   string `json:"code"`
	Method string `json:"method"`
}

func extractCallStarters(ctx context.Context, python string, reqs map[string]callStarterReq) (map[string]string, error) {
	if len(reqs) == 0 {
		return map[string]string{}, nil
	}
	payload, err := json.Marshal(reqs, json.Deterministic(true))
	if err != nil {
		return nil, err
	}
	cmd := exec.CommandContext(ctx, python, "-I", "-c", callStarterExtractor)
	cmd.Stdin = bytes.NewReader(payload)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	out, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("extract call starters: %w: %s", err, stderr.String())
	}
	var starters map[string]string
	if err := json.Unmarshal(out, &starters); err != nil {
		return nil, fmt.Errorf("decode call starters: %w", err)
	}
	return starters, nil
}

const (
	singleTestStdioStarter = "def solve() -> None:\n    # Прочитай входные данные и выведи ответ.\n    pass\n\n\nif __name__ == \"__main__\":\n    solve()\n"
	multiTestStdioStarter  = "def solve() -> None:\n    # Прочитай один набор входных данных и выведи ответ.\n    pass\n\n\nif __name__ == \"__main__\":\n    t = int(input())\n    for _ in range(t):\n        solve()\n"
)

var (
	reInputSection = regexp.MustCompile(`(?s)<h3>Входные данные</h3>(.*?)<h3>`)
	reMultiTest    = regexp.MustCompile(`(?i)набор(?:а|ов)?\s+входных\s+данных|количество\s+(?:тестов|наборов|таблиц|запросов\s+в\s+тестах)|несколько\s+наборов`)
)

func stdioStarterForStatement(statementHTML string) string {
	section := statementHTML
	if m := reInputSection.FindStringSubmatch(statementHTML); m != nil {
		section = m[1]
	}
	if reMultiTest.MatchString(section) {
		return multiTestStdioStarter
	}
	return singleTestStdioStarter
}
