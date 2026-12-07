package modal

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"

	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

// FlashClose is the Inertia flash key that tells the frontend to close modals.
const FlashClose = "_inertiaui_modal_close"

// Close closes the top modal once the next Inertia page reaches the browser, such as the page a
// redirect leads to. A parent modal beneath it stays open:
//
//	modal.Close(r)
//
//	return web.Back()
//
// The instruction travels as Inertia flash data, so it works from any code that has the request,
// such as an action that doesn't build the response. Like inertia.Flash, Close panics on a route
// without a session.
func Close(r *web.Request) {
	flashClose(r, false, 1, nil)
}

// CloseAll closes every modal once the next Inertia page reaches the browser, as [Close] closes
// the top one.
func CloseAll(r *web.Request) {
	flashClose(r, true, 1, nil)
}

// CloseLevels closes the given number of modals, counted from the top, as [Close] closes the top
// one. A number larger than the stack closes every modal. CloseLevels panics when levels is less
// than one.
func CloseLevels(r *web.Request, levels int) {
	flashClose(r, false, levels, nil)
}

// CloseWith closes the top modal with a result, which the code that opened it receives:
//
//	modal.CloseWith(r, role)
//
//	return web.Back()
//
// The result may be any value that encodes as JSON, such as a model. A result that encodes as
// null, such as nil, closes the modal without one. Like inertia.Flash, CloseWith panics when the
// result can't encode as JSON.
func CloseWith(r *web.Request, result any) {
	flashClose(r, false, 1, result)
}

// CloseAllWith closes every modal, and hands the result to the code that opened the bottom one.
func CloseAllWith(r *web.Request, result any) {
	flashClose(r, true, 1, result)
}

// CloseLevelsWith closes the given number of modals, counted from the top, and hands the result
// to the code that opened the lowest of them. The modals above it close without a result.
// CloseLevelsWith panics when levels is less than one.
func CloseLevelsWith(r *web.Request, levels int, result any) {
	flashClose(r, false, levels, result)
}

// closeInstruction is the instruction to close several modals, or to close them with a result.
type closeInstruction struct {
	All    bool           `json:"all,omitzero"`
	Levels int            `json:"levels,omitzero"`
	Result jsontext.Value `json:"result,omitzero"`
}

// flashClose flashes the instruction to close the top levels of modals, or every modal, with the
// result the lowest of them closes with. Without a result, closing one level or every modal sends
// the plain "top" or "all", as Laravel PHP does.
func flashClose(r *web.Request, every bool, levels int, result any) {
	if levels < 1 {
		panic(fmt.Sprintf("Closing modals needs at least one level, %d given.", levels))
	}

	encoded, err := json.Marshal(result)
	if err != nil {
		panic(fmt.Sprintf("modal: the %T a modal closes with can't encode as JSON: %v", result, err))
	}
	hasResult := string(encoded) != "null"

	var instruction any
	switch {
	case every && !hasResult:
		instruction = "all"
	case levels == 1 && !hasResult:
		instruction = "top"
	case every:
		instruction = closeInstruction{All: true, Result: encoded}
	case !hasResult:
		instruction = closeInstruction{Levels: levels}
	default:
		instruction = closeInstruction{Levels: levels, Result: encoded}
	}

	inertia.Flash(r, FlashClose, instruction)
}
