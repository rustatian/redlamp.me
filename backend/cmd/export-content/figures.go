package main

import "github.com/rustatian/redlamp.me/backend/internal/sets"

type pointerTuple [2]any

type exportFigureRow struct {
	Label    string         `json:"label,omitempty"`
	Cells    []any          `json:"cells"`
	Marked   []int          `json:"marked,omitempty"`
	Dimmed   []int          `json:"dimmed,omitempty"`
	Pointers []pointerTuple `json:"pointers,omitempty"`
	Window   *[2]int        `json:"window,omitzero"`
	Tree     bool           `json:"tree,omitzero"`
}

type exportFigureFrame struct {
	Caption string            `json:"caption"`
	Rows    []exportFigureRow `json:"rows"`
}

type exportFigure struct {
	ID     string              `json:"id"`
	Title  string              `json:"title"`
	Frames []exportFigureFrame `json:"frames"`
}

func convertFigures(src []sets.Figure) []exportFigure {
	out := make([]exportFigure, len(src))
	for i, fig := range src {
		frames := make([]exportFigureFrame, len(fig.Frames))
		for j, frame := range fig.Frames {
			rows := make([]exportFigureRow, len(frame.Rows))
			for k, row := range frame.Rows {
				var ptrs []pointerTuple
				if row.Pointers != nil && len(*row.Pointers) > 0 {
					ptrs = make([]pointerTuple, len(*row.Pointers))
					for pIdx, p := range *row.Pointers {
						ptrs[pIdx] = pointerTuple{p.Name, p.Cell}
					}
				}
				rows[k] = exportFigureRow{
					Label:    row.Label,
					Cells:    row.Cells,
					Marked:   row.Marked,
					Dimmed:   row.Dimmed,
					Pointers: ptrs,
					Window:   row.Window,
					Tree:     row.Tree,
				}
			}
			frames[j] = exportFigureFrame{
				Caption: frame.Caption,
				Rows:    rows,
			}
		}
		out[i] = exportFigure{
			ID:     fig.ID,
			Title:  fig.Title,
			Frames: frames,
		}
	}
	return out
}
