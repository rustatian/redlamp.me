// Command sitegen builds the public Windows 95 desktop of redlamp.me into an output directory.
package main

import (
	"flag"
	"log"

	"github.com/rustatian/redlamp.me/backend/internal/site"
)

func main() {
	outDir := flag.String("out", "../dist", "output directory for the built static site")
	publicDir := flag.String("public", "../public", "directory of static public files to copy first")
	version := flag.String("version", "", "application version shown in About REDLAMP 95")
	flag.Parse()

	if err := site.Build(site.Options{
		OutDir:    *outDir,
		PublicDir: *publicDir,
		Version:   *version,
	}); err != nil {
		log.Fatalf("sitegen: %v", err)
	}
}
