package main

import (
	"fmt"
	"html"
	"regexp"
	"strconv"
	"strings"
)

// inlineExercise holds one interactive lesson exercise migrated from complexity chapter HTML.
type inlineExercise struct {
	ID          string
	Question    string
	Answer      string
	Hint        string
	Explanation string
}

// convertedDoc holds the lossless Markdown output plus extracted metadata.
type convertedDoc struct {
	Markdown        string
	EditorialCredit string
	Exercises       []inlineExercise
}

var (
	reAttr       = regexp.MustCompile(`([a-zA-Z0-9-]+)="([^"]*)"`)
	reSmallP     = regexp.MustCompile(`(?s)^<p class="small">(.*?)</p>$`)
	reCodeInner  = regexp.MustCompile(`<([a-zA-Z][a-zA-Z0-9]*)`)
	reHTMLTag    = regexp.MustCompile(`<[^>]+>`)
	reMathInline = regexp.MustCompile(`(?s)\\\(.*?\\\)|\\\[.*?\\\]`)
)

// htmlToMarkdown converts a validated redlamp.me HTML fragment into lossless Markdown.
func htmlToMarkdown(src string, extractCredit bool) (convertedDoc, error) {
	var result convertedDoc
	blocks, err := parseHTMLBlocks(strings.TrimSpace(src), extractCredit, &result)
	if err != nil {
		return convertedDoc{}, err
	}
	result.Markdown = strings.Join(blocks, "\n\n") + "\n"
	return result, nil
}

func isBlockTag(name string) bool {
	switch name {
	case "h2", "h3", "p", "figure", "div", "pre", "ul", "ol", "table", "details":
		return true
	}
	return false
}

func findNextBlockTag(src string, start int) int {
	pos := start
	for pos < len(src) {
		lt := strings.IndexByte(src[pos:], '<')
		if lt < 0 {
			return len(src)
		}
		pos += lt
		tagName, _, _, err := readOpenTag(src, pos)
		if err == nil && isBlockTag(tagName) {
			return pos
		}
		pos++
	}
	return len(src)
}

func parseHTMLBlocks(src string, extractCredit bool, doc *convertedDoc) ([]string, error) {
	var out []string
	pos := 0
	for pos < len(src) {
		for pos < len(src) && isASCIIWhitespace(src[pos]) {
			pos++
		}
		if pos >= len(src) {
			break
		}
		isBlockStart := false
		if src[pos] == '<' {
			if tagName, _, _, err := readOpenTag(src, pos); err == nil && isBlockTag(tagName) {
				isBlockStart = true
			}
		}
		if !isBlockStart {
			next := findNextBlockTag(src, pos)
			raw := src[pos:next]
			pos = next
			text := strings.TrimSpace(convertInlineHTML(raw))
			if text != "" {
				out = append(out, text)
			}
			continue
		}

		tagName, attrs, tagEnd, err := readOpenTag(src, pos)
		if err != nil {
			return nil, err
		}
		closeIdx, afterClose, err := findMatchingClose(src, tagName, tagEnd)
		if err != nil {
			return nil, fmt.Errorf("block <%s> at offset %d: %w", tagName, pos, err)
		}
		inner := src[tagEnd:closeIdx]
		full := src[pos:afterClose]
		pos = afterClose

		switch tagName {
		case "h2":
			text := strings.TrimSpace(convertInlineHTML(inner))
			if id := attrs["id"]; id != "" {
				out = append(out, fmt.Sprintf("## %s {#%s}", text, id))
			} else {
				out = append(out, "## "+text)
			}
		case "h3":
			out = append(out, "### "+strings.TrimSpace(convertInlineHTML(inner)))
		case "p":
			if extractCredit && attrs["class"] == "small" {
				if m := reSmallP.FindStringSubmatch(strings.TrimSpace(full)); m != nil {
					doc.EditorialCredit = strings.TrimSpace(html.UnescapeString(m[1]))
					continue
				}
			}
			body := strings.TrimSpace(convertInlineHTML(inner))
			if attrs["class"] == "lead" {
				out = append(out, ":::lead\n"+body+"\n:::")
			} else {
				out = append(out, body)
			}
		case "figure":
			id := attrs["data-figure"]
			if id == "" {
				return nil, fmt.Errorf("figure without data-figure attribute: %q", full)
			}
			out = append(out, ":::figure "+id)
		case "div":
			if exID := attrs["data-exercise"]; exID != "" {
				doc.Exercises = append(doc.Exercises, inlineExercise{
					ID:          exID,
					Question:    html.UnescapeString(attrs["data-question"]),
					Answer:      html.UnescapeString(attrs["data-answer"]),
					Hint:        html.UnescapeString(attrs["data-hint"]),
					Explanation: html.UnescapeString(attrs["data-explanation"]),
				})
				out = append(out, ":::exercise "+exID)
				continue
			}
			if attrs["class"] == "rule" {
				sub, err := parseHTMLBlocks(strings.TrimSpace(inner), false, doc)
				if err != nil {
					return nil, err
				}
				out = append(out, ":::rule\n"+strings.Join(sub, "\n\n")+"\n:::")
				continue
			}
			return nil, fmt.Errorf("unexpected div: %q", full)
		case "pre":
			fence, err := convertPreBlock(attrs, inner)
			if err != nil {
				return nil, err
			}
			out = append(out, fence)
		case "ul":
			listMD, err := convertListBlock(inner, false, 1, 0)
			if err != nil {
				return nil, err
			}
			out = append(out, listMD)
		case "ol":
			start := 1
			if rawStart := attrs["start"]; rawStart != "" {
				n, err := strconv.Atoi(rawStart)
				if err != nil {
					return nil, fmt.Errorf("invalid ol start %q: %w", rawStart, err)
				}
				start = n
			}
			listMD, err := convertListBlock(inner, true, start, 0)
			if err != nil {
				return nil, err
			}
			out = append(out, listMD)
		case "table":
			// Preserve HTML table verbatim to keep caption, th scope, and inline math lossless.
			out = append(out, strings.TrimSpace(full))
		case "details":
			detMD, err := convertDetailsBlock(inner, doc)
			if err != nil {
				return nil, err
			}
			out = append(out, detMD)
		default:
			return nil, fmt.Errorf("unexpected top-level tag <%s>", tagName)
		}
	}
	return out, nil
}

func convertPreBlock(attrs map[string]string, inner string) (string, error) {
	trimmed := strings.TrimSpace(inner)
	if strings.HasPrefix(trimmed, "<code") && strings.HasSuffix(trimmed, "</code>") {
		_, codeAttrs, tagEnd, err := readOpenTag(trimmed, 0)
		if err != nil {
			return "", err
		}
		codeBody := strings.TrimSuffix(trimmed[tagEnd:], "</code>")
		lang := strings.TrimPrefix(codeAttrs["class"], "language-")
		info := lang
		if attrs["class"] == "no-run" {
			if info != "" {
				info += " no-run"
			} else {
				info = "no-run"
			}
		}
		text := html.UnescapeString(codeBody)
		text = strings.TrimSuffix(text, "\n")
		return "```" + info + "\n" + text + "\n```", nil
	}
	text := html.UnescapeString(inner)
	text = strings.TrimSuffix(text, "\n")
	return "```text\n" + text + "\n```", nil
}

func convertDetailsBlock(inner string, doc *convertedDoc) (string, error) {
	s := strings.TrimSpace(inner)
	tagName, _, tagEnd, err := readOpenTag(s, 0)
	if err != nil || tagName != "summary" {
		return "", fmt.Errorf("details missing summary: %q", s)
	}
	closeIdx, afterClose, err := findMatchingClose(s, "summary", tagEnd)
	if err != nil {
		return "", err
	}
	summary := strings.TrimSpace(s[tagEnd:closeIdx])
	rest, err := parseHTMLBlocks(strings.TrimSpace(s[afterClose:]), false, doc)
	if err != nil {
		return "", err
	}
	return "<details>\n<summary>" + summary + "</summary>\n\n" + strings.Join(rest, "\n\n") + "\n\n</details>", nil
}

func convertListBlock(inner string, ordered bool, start int, depth int) (string, error) {
	var lines []string
	pos := 0
	index := start
	pad := strings.Repeat("  ", depth)
	for pos < len(inner) {
		for pos < len(inner) && isASCIIWhitespace(inner[pos]) {
			pos++
		}
		if pos >= len(inner) {
			break
		}
		tagName, _, tagEnd, err := readOpenTag(inner, pos)
		if err != nil || tagName != "li" {
			return "", fmt.Errorf("expected <li> inside list at offset %d, got <%s>", pos, tagName)
		}
		closeIdx, afterClose, err := findMatchingClose(inner, "li", tagEnd)
		if err != nil {
			return "", err
		}
		liBody := strings.TrimSpace(inner[tagEnd:closeIdx])
		pos = afterClose

		bullet := "- "
		if ordered {
			bullet = strconv.Itoa(index) + ". "
			index++
		}
		rendered, err := convertListItemBody(liBody, depth)
		if err != nil {
			return "", err
		}
		lines = append(lines, pad+bullet+rendered)
	}
	return strings.Join(lines, "\n"), nil
}

func convertListItemBody(body string, depth int) (string, error) {
	// Check if list item contains a nested <ul> or <ol>.
	ulIdx := strings.Index(body, "<ul")
	olIdx := strings.Index(body, "<ol")
	splitAt := -1
	if ulIdx >= 0 {
		splitAt = ulIdx
	}
	if olIdx >= 0 && (splitAt < 0 || olIdx < splitAt) {
		splitAt = olIdx
	}
	if splitAt < 0 {
		return normalizeSingleLine(convertInlineHTML(body)), nil
	}
	head := normalizeSingleLine(convertInlineHTML(strings.TrimSpace(body[:splitAt])))
	tail := strings.TrimSpace(body[splitAt:])
	tagName, attrs, tagEnd, err := readOpenTag(tail, 0)
	if err != nil {
		return "", err
	}
	closeIdx, afterClose, err := findMatchingClose(tail, tagName, tagEnd)
	if err != nil {
		return "", err
	}
	start := 1
	if raw := attrs["start"]; raw != "" {
		if n, convErr := strconv.Atoi(raw); convErr == nil {
			start = n
		}
	}
	nested, err := convertListBlock(tail[tagEnd:closeIdx], tagName == "ol", start, depth+1)
	if err != nil {
		return "", err
	}
	after := strings.TrimSpace(tail[afterClose:])
	if after != "" {
		return head + "\n" + nested + "\n" + strings.Repeat("  ", depth+1) + normalizeSingleLine(convertInlineHTML(after)), nil
	}
	return head + "\n" + nested, nil
}

func normalizeSingleLine(s string) string {
	s = strings.ReplaceAll(s, "\r\n", " ")
	s = strings.ReplaceAll(s, "\n", " ")
	return strings.TrimSpace(s)
}

func convertInlineHTML(src string) string {
	var out strings.Builder
	pos := 0
	for pos < len(src) {
		lt := strings.IndexByte(src[pos:], '<')
		if lt < 0 {
			out.WriteString(unescapeProse(src[pos:]))
			break
		}
		if lt > 0 {
			out.WriteString(unescapeProse(src[pos : pos+lt]))
			pos += lt
		}
		tagName, _, tagEnd, err := readOpenTag(src, pos)
		if err != nil {
			out.WriteByte(src[pos])
			pos++
			continue
		}
		if tagName == "br" {
			out.WriteString("<br>")
			pos = tagEnd
			continue
		}
		closeIdx, afterClose, err := findMatchingClose(src, tagName, tagEnd)
		if err != nil {
			out.WriteString(src[pos:tagEnd])
			pos = tagEnd
			continue
		}
		inner := src[tagEnd:closeIdx]
		full := src[pos:afterClose]
		pos = afterClose

		switch tagName {
		case "code":
			if reCodeInner.MatchString(inner) || strings.ContainsRune(inner, '`') {
				// Keep inline HTML code verbatim when nested sup/sub/strong is present.
				out.WriteString(full)
			} else {
				out.WriteByte('`')
				out.WriteString(html.UnescapeString(inner))
				out.WriteByte('`')
			}
		case "strong":
			rendered := convertInlineHTML(inner)
			if rendered == "" || rendered != strings.TrimSpace(rendered) || strings.ContainsRune(rendered, '*') {
				out.WriteString("<strong>")
				out.WriteString(rendered)
				out.WriteString("</strong>")
			} else {
				out.WriteString("**")
				out.WriteString(rendered)
				out.WriteString("**")
			}
		case "em":
			rendered := convertInlineHTML(inner)
			if rendered == "" || rendered != strings.TrimSpace(rendered) || strings.ContainsRune(rendered, '*') {
				out.WriteString("<em>")
				out.WriteString(rendered)
				out.WriteString("</em>")
			} else {
				out.WriteByte('*')
				out.WriteString(rendered)
				out.WriteByte('*')
			}
		case "sup", "sub":
			out.WriteByte('<')
			out.WriteString(tagName)
			out.WriteByte('>')
			out.WriteString(convertInlineHTML(inner))
			out.WriteString("</")
			out.WriteString(tagName)
			out.WriteByte('>')
		default:
			out.WriteString(full)
		}
	}
	return out.String()
}

func unescapeProse(s string) string {
	// Convert HTML &lt;/&gt; inside KaTeX math to \lt/\gt so Markdown/HTML parsers
	// never confuse math inequalities like h_i < H with HTML tags.
	if strings.Contains(s, `\(`) || strings.Contains(s, `\[`) {
		s = reMathInline.ReplaceAllStringFunc(s, func(mathSeg string) string {
			mathSeg = replaceMathAngleEntity(mathSeg, "&lt;", `\lt`)
			mathSeg = replaceMathAngleEntity(mathSeg, "&gt;", `\gt`)
			return mathSeg
		})
	}
	return html.UnescapeString(s)
}

func replaceMathAngleEntity(s, entity, cmd string) string {
	var out strings.Builder
	pos := 0
	for pos < len(s) {
		idx := strings.Index(s[pos:], entity)
		if idx < 0 {
			out.WriteString(s[pos:])
			break
		}
		out.WriteString(s[pos : pos+idx])
		out.WriteString(cmd)
		after := pos + idx + len(entity)
		if after < len(s) && (s[after] >= 'a' && s[after] <= 'z' || s[after] >= 'A' && s[after] <= 'Z') {
			out.WriteByte(' ')
		}
		pos = after
	}
	return out.String()
}

func readOpenTag(src string, pos int) (string, map[string]string, int, error) {
	if pos >= len(src) || src[pos] != '<' {
		return "", nil, pos, fmt.Errorf("expected '<' at %d", pos)
	}
	end := strings.IndexByte(src[pos:], '>')
	if end < 0 {
		return "", nil, pos, fmt.Errorf("unterminated tag at %d", pos)
	}
	tagContent := strings.TrimSpace(src[pos+1 : pos+end])
	tagContent = strings.TrimSuffix(tagContent, "/")
	tagContent = strings.TrimSpace(tagContent)
	if tagContent == "" || strings.HasPrefix(tagContent, "/") {
		return "", nil, pos, fmt.Errorf("unexpected tag <%s> at %d", tagContent, pos)
	}
	name, attrPart, _ := strings.Cut(tagContent, " ")
	name = strings.ToLower(strings.TrimSpace(name))
	attrs := map[string]string{}
	for _, m := range reAttr.FindAllStringSubmatch(attrPart, -1) {
		attrs[strings.ToLower(m[1])] = m[2]
	}
	return name, attrs, pos + end + 1, nil
}

func findMatchingClose(src, tagName string, start int) (int, int, error) {
	depth := 1
	pos := start
	for pos < len(src) {
		lt := strings.IndexByte(src[pos:], '<')
		if lt < 0 {
			return 0, 0, fmt.Errorf("missing closing </%s>", tagName)
		}
		pos += lt
		gt := strings.IndexByte(src[pos:], '>')
		if gt < 0 {
			return 0, 0, fmt.Errorf("unterminated tag while scanning </%s>", tagName)
		}
		raw := strings.TrimSpace(src[pos+1 : pos+gt])
		if rest, isClose := strings.CutPrefix(raw, "/"); isClose {
			name := strings.ToLower(strings.TrimSpace(rest))
			if name == tagName {
				depth--
				if depth == 0 {
					return pos, pos + gt + 1, nil
				}
			}
		} else if !strings.HasSuffix(raw, "/") {
			name, _, _ := strings.Cut(raw, " ")
			if strings.ToLower(strings.TrimSpace(name)) == tagName {
				depth++
			}
		}
		pos += gt + 1
	}
	return 0, 0, fmt.Errorf("missing closing </%s>", tagName)
}

func isASCIIWhitespace(b byte) bool {
	return b == ' ' || b == '\t' || b == '\n' || b == '\r'
}

// plainTextFromHTML strips tags and collapses spaces for teaser extraction.
func plainTextFromHTML(s string) string {
	noMath := reMathInline.ReplaceAllString(s, " ")
	noTags := reHTMLTag.ReplaceAllString(noMath, " ")
	return strings.Join(strings.Fields(html.UnescapeString(noTags)), " ")
}
