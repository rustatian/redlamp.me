// Package settest gives tests the JSON copy of the learning sets.
package settest

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"errors"
	"io"
	"maps"
	"slices"
	"sync"
	"testing"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// sets.json is the JSON copy of the learning sets. The test TestSetsEqualTheFile of package content keeps it equal to the Go content and writes it with -update.
//
//go:embed sets.json
var golden []byte

var loadGolden = sync.OnceValues(func() ([]sets.LearningSet, error) {
	return decodeGolden(golden)
})

func decodeGolden(data []byte) ([]sets.LearningSet, error) {
	var content []sets.LearningSet
	decoder := json.NewDecoder(bytes.NewReader(data))
	// A key that the model does not have is a gap of the model.
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&content); err != nil {
		return nil, err
	}
	var extra any
	if err := decoder.Decode(&extra); !errors.Is(err, io.EOF) {
		return nil, errors.New("sets.json: trailing data after JSON value")
	}
	for _, set := range content {
		for _, chapter := range set.Chapters {
			for i, card := range chapter.Cards {
				// The answer of a choice card and of a code card is the index of an option. JSON gives a float64.
				if index, ok := card.Answer.(float64); ok {
					chapter.Cards[i].Answer = int(index)
				}
			}
			for _, figure := range chapter.Figures {
				for _, frame := range figure.Frames {
					for _, row := range frame.Rows {
						for i, cell := range row.Cells {
							// A whole number in a cell is an int in the Go content.
							if number, ok := cell.(float64); ok && number == float64(int(number)) {
								row.Cells[i] = int(number)
							}
						}
					}
				}
			}
		}
	}
	return content, nil
}

func clonePtr[T any](p *T) *T {
	if p == nil {
		return nil
	}
	return new(*p)
}

func cloneSets(src []sets.LearningSet) []sets.LearningSet {
	out := slices.Clone(src)
	for i := range out {
		out[i].Topics = slices.Clone(out[i].Topics)
		out[i].Chapters = slices.Clone(out[i].Chapters)
		for j := range out[i].Chapters {
			ch := &out[i].Chapters[j]
			ch.Prerequisites = slices.Clone(ch.Prerequisites)
			ch.Links = slices.Clone(ch.Links)
			ch.Tasks = slices.Clone(ch.Tasks)
			for k := range ch.Tasks {
				task := &ch.Tasks[k]
				task.Number = clonePtr(task.Number)
				task.Topics = slices.Clone(task.Topics)
				if task.Tests != nil {
					tests := *task.Tests
					tests.Cases = slices.Clone(tests.Cases)
					for c := range tests.Cases {
						tests.Cases[c].Expected = clonePtr(tests.Cases[c].Expected)
					}
					task.Tests = &tests
				}
			}
			ch.Cards = slices.Clone(ch.Cards)
			for k := range ch.Cards {
				card := &ch.Cards[k]
				card.Options = slices.Clone(card.Options)
				card.OptionExplains = slices.Clone(card.OptionExplains)
				card.CommonMistakes = maps.Clone(card.CommonMistakes)
			}
			ch.Figures = slices.Clone(ch.Figures)
			for k := range ch.Figures {
				fig := &ch.Figures[k]
				fig.Frames = slices.Clone(fig.Frames)
				for f := range fig.Frames {
					frame := &fig.Frames[f]
					frame.Rows = slices.Clone(frame.Rows)
					for r := range frame.Rows {
						row := &frame.Rows[r]
						row.Cells = slices.Clone(row.Cells)
						row.Marked = slices.Clone(row.Marked)
						row.Dimmed = slices.Clone(row.Dimmed)
						row.Window = clonePtr(row.Window)
						if row.Pointers != nil {
							p := slices.Clone(*row.Pointers)
							row.Pointers = &p
						}
					}
				}
			}
		}
	}
	return out
}

// Golden returns an isolated copy of the learning sets from sets.json. A test uses them as the content of a server.
func Golden(t testing.TB) []sets.LearningSet {
	t.Helper()
	content, err := loadGolden()
	if err != nil {
		t.Fatal(err)
	}
	return cloneSets(content)
}
