package modal_test

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"io/fs"
	"os"
	"testing"
	"time"

	"github.com/google/go-cmp/cmp"

	modal "github.com/inertiaui/modal/go"
)

// options builds the options of each case in demo-app/tests/Fixtures/modal-options.json, which
// the PHP tests in demo-app/tests/Unit/ModalOptionsFixturesTest.php build as well.
var options = map[string]any{
	"a config with every frontend default": modal.NewConfig(),
	"a modal":                              modal.NewConfig().Modal(),
	"a slideover on the left with its classes": modal.NewConfig().
		Slideover().
		Left().
		MaxWidth("3xl").
		PartClasses(map[string]string{"title": " text-xl font-bold ", "panel": "p-8 bg-white"}).
		PartClass("description", "text-sm").
		WithoutPartClass("description"),
	"a modal that only closes explicitly": modal.NewConfig().
		Modal().
		CloseButton(false).
		CloseExplicitly().
		CloseOnClickOutside(false).
		Blocking(false).
		Center(),
	"a modal at the top":                    modal.NewConfig().Top(),
	"a slideover on the right":              modal.NewConfig().Slideover().Right(),
	"a modal at the bottom":                 modal.NewConfig().Position(modal.PositionBottom),
	"a modal with a stack style of its own": modal.NewConfig().Modal().Stack("fan"),
	"an alert dialog":                       modal.NewConfig().Role(modal.RoleAlertDialog),
	"a modal with the dialog role that scrolls inside": modal.NewConfig().
		Modal().
		Role(modal.RoleDialog).
		Scroll(modal.ScrollInside),
	"a slideover that scrolls outside": modal.NewConfig().Slideover().Scroll(modal.ScrollOutside),
	"a modal with Escape turned off and focus targets": modal.NewConfig().
		Modal().
		CloseOnEscape(false).
		InitialFocus("#email").
		FinalFocus(`[data-row="5"] .edit`),
	"a slideover at the bottom":                                         modal.NewConfig().Slideover().Bottom(),
	"a fullscreen modal at the full width":                              modal.NewConfig().Modal().MaxWidth("full").Fullscreen(),
	"a modal that fills the screen below md":                            modal.NewConfig().FullscreenBelow("md"),
	"a modal that never fills the screen":                               modal.NewConfig().WithoutFullscreenBelow(),
	"a slideover that does not close on a swipe":                        modal.NewConfig().Slideover().SwipeToClose(false),
	"a modal that shows as a sheet below md":                            modal.NewConfig().SheetBelow("md"),
	"a modal that never shows as a sheet":                               modal.NewConfig().WithoutSheetBelow(),
	"a modal that reloads what is beneath it once it closes":            modal.NewConfig().ReloadOnClose(),
	"a modal that reloads some props beneath it once it closes":         modal.NewConfig().ReloadOnCloseOnly("invoices", "total"),
	"a modal that reloads the props beneath it but some once it closes": modal.NewConfig().ReloadOnCloseExcept("activity"),
	"a visit with every frontend default":                               modal.NewVisit(),
	"a visit without a progress bar":                                    modal.NewVisit().WithoutProgress(),
	"a visit with empty data and headers":                               modal.NewVisit().Data(map[string]any{}).Headers(map[string]string{}),
	"a visit with every option": modal.NewVisit().
		Method("post").
		Navigate().
		Replace().
		Data(map[string]any{"name": "Taylor", "roles": []int{1, 2}}).
		Headers(map[string]string{"X-Team": "7"}).
		Config(modal.NewConfig().
			Slideover().
			Right().
			Stack("dim").
			Role(modal.RoleAlertDialog).
			Scroll(modal.ScrollInside)).
		QueryStringArrayFormat(modal.QueryStringIndices).
		ProgressDelay(500 * time.Millisecond).
		Instant(),
	"a visit that turns off navigate, replace, and instant": modal.NewVisit().
		Navigate(false).
		Replace(false).
		Instant(false).
		QueryStringArrayFormat(modal.QueryStringBrackets),
}

func TestOptionsMatchTheSharedFixtures(t *testing.T) {
	if _, err := os.Stat("../demo-app"); errors.Is(err, fs.ErrNotExist) {
		t.Skip("the shared fixtures live in the repository, outside the module")
	}

	data, err := os.ReadFile("../demo-app/tests/Fixtures/modal-options.json")
	if err != nil {
		t.Fatal(err)
	}
	var fixtures []struct {
		Name    string         `json:"name"`
		Options jsontext.Value `json:"options"`
	}
	if err := json.Unmarshal(data, &fixtures); err != nil {
		t.Fatal(err)
	}
	if len(fixtures) != len(options) {
		t.Errorf("read %d fixtures for %d options", len(fixtures), len(options))
	}

	for _, fixture := range fixtures {
		t.Run(fixture.Name, func(t *testing.T) {
			built, ok := options[fixture.Name]
			if !ok {
				t.Fatal("the fixture has no options in this test")
			}
			encoded, err := json.Marshal(built)
			if err != nil {
				t.Fatal(err)
			}

			var got, want any
			json.Unmarshal(encoded, &got)
			json.Unmarshal(fixture.Options, &want)
			if diff := cmp.Diff(want, got); diff != "" {
				t.Errorf("options differ (-want +got):\n%s", diff)
			}
		})
	}
}

func TestTheOptionsKeepTheOrderOfLaravelPHP(t *testing.T) {
	visit, _ := json.Marshal(modal.NewVisit())
	if want := `{"method":null,"navigate":null,"replace":null,"data":null,"headers":null,"config":null,"queryStringArrayFormat":null,"progress":null,"instant":null}`; string(visit) != want {
		t.Errorf("got %s, want %s", visit, want)
	}

	config, _ := json.Marshal(modal.NewConfig())
	if want := `{"type":null,"modal":false,"slideover":false,"closeButton":null,"closeExplicitly":null,"closeOnClickOutside":null,"closeOnEscape":null,"initialFocus":null,"finalFocus":null,"blocking":null,"maxWidth":null,"partClasses":null,"position":null,"stack":null,"role":null,"scroll":null,"fullscreen":null,"fullscreenBelow":null,"swipeToClose":null,"sheetBelow":null,"reloadOnClose":null}`; string(config) != want {
		t.Errorf("got %s, want %s", config, want)
	}
}

func TestReloadOptionsCombineInEitherOrderAndABooleanResetsThem(t *testing.T) {
	for _, config := range []*modal.Config{
		modal.NewConfig().ReloadOnCloseAll().ReloadOnCloseOnly("invoices", "total").ReloadOnCloseExcept("activity").CloseOnReloadError(404, 410),
		modal.NewConfig().CloseOnReloadError(404, 410).ReloadOnCloseExcept("activity").ReloadOnCloseOnly("invoices", "total").ReloadOnCloseAll(),
	} {
		assertReloadOptions(t, config, `{"all":true,"only":["invoices","total"],"except":["activity"],"closeOnError":[404,410]}`)
		assertReloadOptions(t, config.ReloadOnClose(false), `false`)
		assertReloadOptions(t, config.ReloadOnClose(), `true`)
	}

	assertReloadOptions(t, modal.NewConfig().ReloadOnClose(false).ReloadOnCloseAll(), `{"all":true}`)
	assertReloadOptions(t, modal.NewConfig().CloseOnReloadError(404), `{"closeOnError":[404]}`)
	assertReloadOptions(t, modal.NewConfig().ReloadOnCloseAll().CloseOnReloadError(404).CloseOnReloadError(), `{"all":true}`)
}

func assertReloadOptions(t *testing.T, config *modal.Config, want string) {
	t.Helper()

	encoded, err := json.Marshal(config)
	if err != nil {
		t.Fatal(err)
	}
	var got map[string]jsontext.Value
	if err := json.Unmarshal(encoded, &got); err != nil {
		t.Fatal(err)
	}
	var actual, expected any
	if err := json.Unmarshal(got["reloadOnClose"], &actual); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal([]byte(want), &expected); err != nil {
		t.Fatal(err)
	}
	if diff := cmp.Diff(expected, actual); diff != "" {
		t.Errorf("reloadOnClose differs (-want +got):\n%s", diff)
	}
}

func TestAMaxWidthOutsideTailwindsNamesPanics(t *testing.T) {
	assertPanics(t, "Invalid max width provided. Please use a value between sm and 7xl, or full.", func() {
		modal.NewConfig().MaxWidth("8xl")
	})

	for _, width := range []string{"sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "full"} {
		modal.NewConfig().MaxWidth(width)
	}
}

func TestABreakpointOutsideTailwindsNamesPanics(t *testing.T) {
	const message = "Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl."
	assertPanics(t, message, func() { modal.NewConfig().FullscreenBelow("3xl") })
	assertPanics(t, message, func() { modal.NewConfig().SheetBelow("xs") })

	for _, breakpoint := range []string{"sm", "md", "lg", "xl", "2xl"} {
		modal.NewConfig().FullscreenBelow(breakpoint).SheetBelow(breakpoint)
	}
}

func assertPanics(t *testing.T, message string, f func()) {
	t.Helper()

	defer func() {
		t.Helper()
		if got := recover(); got != message {
			t.Errorf("got the panic %v, want %q", got, message)
		}
	}()
	f()
}
