package main

import (
	"bytes"
	"context"
	"encoding/json/v2"
	"fmt"
	"os/exec"
	"strings"

	"golang.org/x/net/html"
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

var multiTestPhrases = []string{
	"набор входных данных",
	"набора входных данных",
	"наборов входных данных",
	"количество тестов",
	"количество наборов",
	"количество таблиц",
	"количество запросов в тестах",
	"несколько наборов",
}

func inputSectionPlainText(statementHTML string) string {
	nodes, err := parseHTMLFragment(statementHTML)
	if err != nil {
		return statementHTML
	}
	var section strings.Builder
	collecting := false
	for _, n := range nodes {
		if n.Type == html.ElementNode && n.Data == "h3" {
			heading := strings.TrimSpace(nodeRawText(n))
			if heading == "Входные данные" {
				collecting = true
				continue
			}
			if collecting {
				break
			}
		}
		if collecting {
			section.WriteString(nodeRawText(n))
			section.WriteByte(' ')
		}
	}
	if section.Len() == 0 {
		return plainTextFromHTML(statementHTML)
	}
	return strings.Join(strings.Fields(section.String()), " ")
}

func stdioStarterForStatement(statementHTML string) string {
	lower := strings.ToLower(inputSectionPlainText(statementHTML))
	for _, phrase := range multiTestPhrases {
		if strings.Contains(lower, phrase) {
			return multiTestStdioStarter
		}
	}
	return singleTestStdioStarter
}
