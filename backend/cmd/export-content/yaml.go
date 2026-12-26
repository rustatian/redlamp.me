package main

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// yamlNode represents a structured YAML 1.2 document node with deterministic key ordering.
type yamlNode interface {
	isYAMLNode()
}

type yamlMap struct {
	fields []yamlField
}

type yamlField struct {
	key   string
	value yamlNode
}

type yamlSeq struct {
	items []yamlNode
}

type yamlStr struct {
	value string
	block bool
}

type yamlInt struct {
	value int64
}

type yamlBool struct {
	value bool
}

func (yamlMap) isYAMLNode()  {}
func (yamlSeq) isYAMLNode()  {}
func (yamlStr) isYAMLNode()  {}
func (yamlInt) isYAMLNode()  {}
func (yamlBool) isYAMLNode() {}

func (m *yamlMap) add(key string, value yamlNode) {
	m.fields = append(m.fields, yamlField{key: key, value: value})
}

func (m *yamlMap) addStr(key, value string) {
	m.add(key, yamlStr{value: value})
}

func (m *yamlMap) addBlockStr(key, value string) {
	m.add(key, yamlStr{value: value, block: true})
}

func (m *yamlMap) addStrNonEmpty(key, value string) {
	if value != "" {
		m.addStr(key, value)
	}
}

func (m *yamlMap) addInt(key string, value int64) {
	m.add(key, yamlInt{value: value})
}

func (m *yamlMap) addBool(key string, value bool) {
	m.add(key, yamlBool{value: value})
}

func yamlStrSeq(items []string) yamlSeq {
	nodes := make([]yamlNode, len(items))
	for i, item := range items {
		nodes[i] = yamlStr{value: item}
	}
	return yamlSeq{items: nodes}
}

func marshalYAML(root yamlNode) ([]byte, error) {
	var out strings.Builder
	if err := writeYAMLNode(&out, root, 0); err != nil {
		return nil, err
	}
	text := out.String()
	if !strings.HasSuffix(text, "\n") {
		text += "\n"
	}
	return []byte(text), nil
}

func writeYAMLNode(out *strings.Builder, node yamlNode, indent int) error {
	switch v := node.(type) {
	case yamlMap:
		return writeYAMLMap(out, v, indent)
	case yamlSeq:
		return writeYAMLSeq(out, v, indent)
	default:
		s, err := formatYAMLScalar(node)
		if err != nil {
			return err
		}
		out.WriteString(s)
		out.WriteByte('\n')
		return nil
	}
}

func writeYAMLMap(out *strings.Builder, m yamlMap, indent int) error {
	if len(m.fields) == 0 {
		out.WriteString("{}\n")
		return nil
	}
	pad := strings.Repeat(" ", indent)
	for _, field := range m.fields {
		out.WriteString(pad)
		out.WriteString(formatYAMLKey(field.key))
		out.WriteByte(':')
		if err := writeYAMLFieldValue(out, field.value, indent); err != nil {
			return err
		}
	}
	return nil
}

func writeYAMLFieldValue(out *strings.Builder, value yamlNode, indent int) error {
	switch v := value.(type) {
	case yamlMap:
		if len(v.fields) == 0 {
			out.WriteString(" {}\n")
			return nil
		}
		out.WriteByte('\n')
		return writeYAMLMap(out, v, indent+2)
	case yamlSeq:
		if len(v.items) == 0 {
			out.WriteString(" []\n")
			return nil
		}
		out.WriteByte('\n')
		return writeYAMLSeq(out, v, indent+2)
	case yamlStr:
		if v.block || strings.Contains(v.value, "\n") {
			if canWriteBlockScalar(v.value) {
				writeYAMLBlockScalar(out, v.value, indent+2)
				return nil
			}
		}
		s, err := formatYAMLString(v.value)
		if err != nil {
			return err
		}
		out.WriteByte(' ')
		out.WriteString(s)
		out.WriteByte('\n')
		return nil
	default:
		s, err := formatYAMLScalar(value)
		if err != nil {
			return err
		}
		out.WriteByte(' ')
		out.WriteString(s)
		out.WriteByte('\n')
		return nil
	}
}

func writeYAMLSeq(out *strings.Builder, seq yamlSeq, indent int) error {
	if len(seq.items) == 0 {
		out.WriteString("[]\n")
		return nil
	}
	pad := strings.Repeat(" ", indent)
	for _, item := range seq.items {
		switch v := item.(type) {
		case yamlMap:
			if len(v.fields) == 0 {
				out.WriteString(pad)
				out.WriteString("- {}\n")
				continue
			}
			out.WriteString(pad)
			out.WriteString("- ")
			out.WriteString(formatYAMLKey(v.fields[0].key))
			out.WriteByte(':')
			if err := writeYAMLFieldValue(out, v.fields[0].value, indent+2); err != nil {
				return err
			}
			if len(v.fields) > 1 {
				rest := yamlMap{fields: v.fields[1:]}
				if err := writeYAMLMap(out, rest, indent+2); err != nil {
					return err
				}
			}
		case yamlSeq:
			out.WriteString(pad)
			if len(v.items) == 0 {
				out.WriteString("- []\n")
				continue
			}
			out.WriteString("-\n")
			if err := writeYAMLSeq(out, v, indent+2); err != nil {
				return err
			}
		case yamlStr:
			out.WriteString(pad)
			out.WriteString("-")
			if (v.block || strings.Contains(v.value, "\n")) && canWriteBlockScalar(v.value) {
				writeYAMLBlockScalar(out, v.value, indent+2)
				continue
			}
			s, err := formatYAMLString(v.value)
			if err != nil {
				return err
			}
			out.WriteByte(' ')
			out.WriteString(s)
			out.WriteByte('\n')
		default:
			s, err := formatYAMLScalar(item)
			if err != nil {
				return err
			}
			out.WriteString(pad)
			out.WriteString("- ")
			out.WriteString(s)
			out.WriteByte('\n')
		}
	}
	return nil
}

func canWriteBlockScalar(value string) bool {
	if value == "" || strings.HasSuffix(value, "\n\n") {
		return false
	}
	for _, r := range value {
		if r == '\n' {
			continue
		}
		if r < 0x20 || r == 0x7f || r == 0x85 || r == 0x2028 || r == 0x2029 {
			return false
		}
	}
	return utf8.ValidString(value)
}

func writeYAMLBlockScalar(out *strings.Builder, value string, indent int) {
	chomp := "|-"
	body := value
	if trimmed, ok := strings.CutSuffix(value, "\n"); ok {
		chomp = "|"
		body = trimmed
	}
	lines := strings.Split(body, "\n")
	// Add explicit indent indicator if the first non-empty line starts with a space.
	needIndentIndicator := false
	for _, line := range lines {
		if line != "" {
			needIndentIndicator = strings.HasPrefix(line, " ")
			break
		}
	}
	out.WriteByte(' ')
	if needIndentIndicator {
		if chomp == "|-" {
			out.WriteString("|2-\n")
		} else {
			out.WriteString("|2\n")
		}
	} else {
		out.WriteString(chomp)
		out.WriteByte('\n')
	}
	pad := strings.Repeat(" ", indent)
	for _, line := range lines {
		if line != "" {
			out.WriteString(pad)
			out.WriteString(line)
		}
		out.WriteByte('\n')
	}
}

func formatYAMLScalar(node yamlNode) (string, error) {
	switch v := node.(type) {
	case yamlStr:
		return formatYAMLString(v.value)
	case yamlInt:
		return strconv.FormatInt(v.value, 10), nil
	case yamlBool:
		if v.value {
			return "true", nil
		}
		return "false", nil
	default:
		return "", fmt.Errorf("unsupported scalar node %T", node)
	}
}

func formatYAMLKey(key string) string {
	if isPlainYAMLKey(key) {
		return key
	}
	encoded, err := json.Marshal(key, jsontext.EscapeForHTML(false))
	if err != nil {
		return strconv.Quote(key)
	}
	return string(encoded)
}

func isPlainYAMLKey(key string) bool {
	if key == "" {
		return false
	}
	for i, r := range key {
		isLetter := (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z')
		isDigit := r >= '0' && r <= '9'
		if i == 0 && !isLetter && r != '_' {
			return false
		}
		if !isLetter && !isDigit && r != '_' && r != '-' {
			return false
		}
	}
	return !isYAMLReservedWord(key)
}

func formatYAMLString(value string) (string, error) {
	if isPlainYAMLString(value) {
		return value, nil
	}
	encoded, err := json.Marshal(value, jsontext.EscapeForHTML(false))
	if err != nil {
		return "", err
	}
	return string(encoded), nil
}

func isYAMLReservedWord(s string) bool {
	switch strings.ToLower(s) {
	case "true", "false", "null", "yes", "no", "on", "off", "y", "n", "~", ".inf", "-.inf", "+.inf", ".nan":
		return true
	}
	return false
}

func isPlainYAMLString(s string) bool {
	if s == "" || isYAMLReservedWord(s) {
		return false
	}
	first, _ := utf8.DecodeRuneInString(s)
	last, _ := utf8.DecodeLastRuneInString(s)
	if unicode.IsSpace(first) || unicode.IsSpace(last) {
		return false
	}
	if strings.ContainsAny(s, ":#[]{}\",'&*!|>%@`\\\n\r\t") {
		return false
	}
	if first == '-' || first == '?' || first == '+' || first == '.' || (first >= '0' && first <= '9') {
		return false
	}
	for _, r := range s {
		if r < 0x20 || r == 0x7f || r == 0x85 || r == 0x2028 || r == 0x2029 {
			return false
		}
	}
	return utf8.ValidString(s)
}
