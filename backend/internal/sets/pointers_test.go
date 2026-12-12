package sets

import (
	"reflect"
	"testing"
)

func TestPointersUnmarshalJSON(t *testing.T) {
	tests := []struct {
		name    string
		input   string
		want    Pointers
		wantErr bool
	}{
		{
			name:  "valid ordered object",
			input: `{"r":1,"l":0,"mid":2}`,
			want:  Pointers{{Name: "r", Cell: 1}, {Name: "l", Cell: 0}, {Name: "mid", Cell: 2}},
		},
		{
			name:  "empty object",
			input: `{}`,
			want:  Pointers{},
		},
		{
			name:  "null",
			input: `null`,
			want:  nil,
		},
		{
			name:    "array",
			input:   `[0]`,
			wantErr: true,
		},
		{
			name:    "string",
			input:   `"x"`,
			wantErr: true,
		},
		{
			name:    "non-int value",
			input:   `{"i":"a"}`,
			wantErr: true,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var got Pointers
			err := got.UnmarshalJSON([]byte(tt.input))
			if tt.wantErr {
				if err == nil {
					t.Fatalf("UnmarshalJSON(%s) = nil error, want non-nil error (got %#v)", tt.input, got)
				}
				return
			}
			if err != nil {
				t.Fatalf("UnmarshalJSON(%s): %v", tt.input, err)
			}
			if !reflect.DeepEqual(got, tt.want) {
				t.Errorf("UnmarshalJSON(%s) = %#v, want %#v", tt.input, got, tt.want)
			}
		})
	}
}
