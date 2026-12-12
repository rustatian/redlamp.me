package settest

import (
	"strings"
	"testing"
)

func TestGoldenIsolation(t *testing.T) {
	first := Golden(t)
	if len(first) == 0 || len(first[0].Chapters) == 0 {
		t.Fatal("Golden returned empty learning sets")
	}
	origTitle := first[0].Chapters[0].Title
	origChapters := len(first[0].Chapters)
	first[0].Chapters[0].Title = "mutated"
	first[0].Chapters = first[0].Chapters[:1]
	if len(first[0].Chapters[0].Cards) > 0 {
		first[0].Chapters[0].Cards[0].Prompt = "mutated"
	}

	second := Golden(t)
	if second[0].Chapters[0].Title != origTitle {
		t.Errorf("title leaked mutation: got %q, want %q", second[0].Chapters[0].Title, origTitle)
	}
	if len(second[0].Chapters) != origChapters {
		t.Errorf("chapters slice leaked mutation: got %d, want %d", len(second[0].Chapters), origChapters)
	}
	if len(second[0].Chapters[0].Cards) > 0 && second[0].Chapters[0].Cards[0].Prompt == "mutated" {
		t.Error("card prompt leaked mutation")
	}
}

func TestDecodeGoldenTrailingData(t *testing.T) {
	if _, err := decodeGolden([]byte("[] {}")); err == nil || !strings.Contains(err.Error(), "trailing data") {
		t.Errorf("decodeGolden trailing data error = %v, want trailing data error", err)
	}
}
