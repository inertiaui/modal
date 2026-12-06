// Command check-module-archive checks the zip that the module proxy builds from the module when
// a go/v* tag is pushed, as cargo publish --dry-run checks the crate. It runs from its own
// directory, in a module of its own so the module doesn't depend on golang.org/x/mod:
//
//	go -C scripts/check-module-archive run .
package main

import (
	"fmt"
	"os"

	"golang.org/x/mod/zip"
)

func main() {
	files, err := zip.CheckDir("../..")
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}

	fmt.Printf("The module archive is valid: %d files, %d left out\n", len(files.Valid), len(files.Omitted))
}
