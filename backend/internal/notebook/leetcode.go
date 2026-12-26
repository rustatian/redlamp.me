package notebook

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"time"
	stdUUID "uuid"
)

// LeetCode reads the data of one question from leetcode.com.
type LeetCode interface {
	// Question returns the JSON object with fields of the question titleSlug, or nil when LeetCode has no such question.
	// fields is a GraphQL selection, for example "title difficulty topicTags { name }".
	Question(ctx context.Context, titleSlug, fields string) (json.RawMessage, error)
}

// GraphQL is the LeetCode client for the GraphQL endpoint at URL, for example https://leetcode.com/graphql.
type GraphQL struct {
	URL    string
	Client *http.Client
}

var leetcodeHTTPClient = &http.Client{}

// Question asks for one question and waits at most 5 seconds.
func (g GraphQL) Question(ctx context.Context, titleSlug, fields string) (json.RawMessage, error) {
	body, err := json.Marshal(map[string]any{
		"query":     "query question($titleSlug: String!) { question(titleSlug: $titleSlug) { " + fields + " } }",
		"variables": map[string]string{"titleSlug": titleSlug},
	})
	if err != nil {
		return nil, err
	}
	ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodPost, g.URL, bytes.NewReader(body))
	if err != nil {
		return nil, err
	}
	request.Header.Set("Content-Type", "application/json")
	request.Header.Set("Referer", "https://leetcode.com/problems/"+titleSlug+"/")
	client := g.Client
	if client == nil {
		client = leetcodeHTTPClient
	}
	response, err := client.Do(request)
	if err != nil {
		return nil, err
	}
	defer func() { _ = response.Body.Close() }()
	if response.StatusCode < 200 || response.StatusCode > 299 {
		return nil, fmt.Errorf("LeetCode returned %d", response.StatusCode)
	}
	var answer struct {
		Data *struct {
			Question json.RawMessage `json:"question"`
		} `json:"data"`
		Errors []struct {
			Message string `json:"message"`
		} `json:"errors"`
	}
	// A question with its statement and code snippets is below 1 MiB.
	if err := json.NewDecoder(io.LimitReader(response.Body, 1<<20)).Decode(&answer); err != nil {
		return nil, err
	}
	if len(answer.Errors) > 0 {
		return nil, fmt.Errorf("LeetCode returned GraphQL error: %s", answer.Errors[0].Message)
	}
	if answer.Data == nil || len(answer.Data.Question) == 0 {
		return nil, errors.New("LeetCode returned no data")
	}
	if string(answer.Data.Question) == "null" {
		return nil, nil
	}
	return answer.Data.Question, nil
}

// newID returns a random UUID of version 4: https://www.rfc-editor.org/rfc/rfc9562#name-uuid-version-4
func newID() string {
	return stdUUID.NewV4().String()
}
