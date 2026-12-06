package modal_test

import (
	"bytes"
	"os"
	"testing"
)

// The module archive only holds the files in go/, so the module keeps a copy of the repository's
// license, which pkg.go.dev needs to show the documentation.
func TestTheLicenseMatchesTheRepository(t *testing.T) {
	repository, err := os.ReadFile("../LICENSE.md")
	if err != nil {
		t.Skip("the repository's license lives outside the module")
	}

	module, err := os.ReadFile("LICENSE.md")
	if err != nil {
		t.Fatal(err)
	}

	if !bytes.Equal(module, repository) {
		t.Error("LICENSE.md differs from the repository's LICENSE.md, so copy it again")
	}
}
