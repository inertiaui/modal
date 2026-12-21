package modal

import (
	"bytes"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"maps"
	"slices"
	"strings"
	"time"
)

// Position is where a modal or slideover sits on the screen.
type Position string

const (
	// PositionBottom places the modal at the bottom of the screen.
	PositionBottom Position = "bottom"
	// PositionCenter places the modal in the middle of the screen.
	PositionCenter Position = "center"
	// PositionLeft places the slideover at the left side of the screen.
	PositionLeft Position = "left"
	// PositionRight places the slideover at the right side of the screen.
	PositionRight Position = "right"
	// PositionTop places the modal at the top of the screen.
	PositionTop Position = "top"
)

// Role is the role of a modal's dialog element, which tells screen readers what kind of dialog
// it is.
type Role string

const (
	// RoleAlertDialog is for an urgent message that needs a response, such as a confirmation.
	RoleAlertDialog Role = "alertdialog"
	// RoleDialog is for a regular dialog.
	RoleDialog Role = "dialog"
)

// Scroll is what scrolls once a modal is taller than the screen.
type Scroll string

const (
	// ScrollInside scrolls only the modal's body, so its header and footer stay in view.
	ScrollInside Scroll = "inside"
	// ScrollOutside scrolls the screen around the modal, along with the whole modal.
	ScrollOutside Scroll = "outside"
)

// QueryStringArrayFormat is how the arrays in the query string of a visit are written.
type QueryStringArrayFormat string

const (
	// QueryStringBrackets writes arrays as tags[]=a&tags[]=b.
	QueryStringBrackets QueryStringArrayFormat = "brackets"
	// QueryStringIndices writes arrays as tags[0]=a&tags[1]=b.
	QueryStringIndices QueryStringArrayFormat = "indices"
)

// maxWidths are the widths that MaxWidth accepts, from Tailwind's sm to 7xl, and full.
var maxWidths = []string{"sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "full"}

// breakpoints are the Tailwind breakpoints that FullscreenBelow and SheetBelow accept.
var breakpoints = []string{"sm", "md", "lg", "xl", "2xl"}

// Config holds the options of a single modal, built on the server: its type, how it closes, and
// how it looks. Create one with [NewConfig]:
//
//	config := modal.NewConfig().
//		Slideover().
//		MaxWidth("xl").
//		Left()
//
// It encodes as the config option of the frontend's visitModal function. An option you don't set
// encodes as null, so the modal keeps the frontend's default for it.
type Config struct {
	kind                *string
	closeButton         *bool
	closeExplicitly     *bool
	closeOnClickOutside *bool
	closeOnEscape       *bool
	initialFocus        *string
	finalFocus          *string
	blocking            *bool
	maxWidth            *string
	partClasses         []partClass
	position            *Position
	stack               *string
	role                *Role
	scroll              *Scroll
	fullscreen          *bool
	fullscreenBelow     any
	swipeToClose        *bool
	sheetBelow          any
	reloadOnClose       any
}

// NewConfig returns options that keep every frontend default.
func NewConfig() *Config {
	return &Config{}
}

// Modal opens the page as a modal.
func (c *Config) Modal() *Config {
	c.kind = new("modal")
	return c
}

// Slideover opens the page as a slideover.
func (c *Config) Slideover() *Config {
	c.kind = new("slideover")
	return c
}

// CloseButton sets whether the modal shows a close button. Without an argument, it shows one.
func (c *Config) CloseButton(enabled ...bool) *Config {
	c.closeButton = flag(enabled)
	return c
}

// CloseExplicitly sets whether the modal only closes through an explicit action, such as its
// close button, instead of through a click outside it or the Escape key.
func (c *Config) CloseExplicitly(enabled ...bool) *Config {
	c.closeExplicitly = flag(enabled)
	return c
}

// CloseOnClickOutside sets whether a click outside the modal closes it.
func (c *Config) CloseOnClickOutside(enabled ...bool) *Config {
	c.closeOnClickOutside = flag(enabled)
	return c
}

// CloseOnEscape sets whether the Escape key closes the modal.
func (c *Config) CloseOnEscape(enabled ...bool) *Config {
	c.closeOnEscape = flag(enabled)
	return c
}

// InitialFocus sets the CSS selector of the element in the modal to focus once it opens.
func (c *Config) InitialFocus(selector string) *Config {
	c.initialFocus = &selector
	return c
}

// FinalFocus sets the CSS selector of the element on the page to focus once the modal closes.
func (c *Config) FinalFocus(selector string) *Config {
	c.finalFocus = &selector
	return c
}

// Blocking sets whether the modal blocks the page beneath it, or leaves the page interactive.
func (c *Config) Blocking(enabled ...bool) *Config {
	c.blocking = flag(enabled)
	return c
}

// MaxWidth sets the maximum width of the modal, from sm to 7xl or full. It panics for any other
// width.
func (c *Config) MaxWidth(width string) *Config {
	if !slices.Contains(maxWidths, width) {
		panic("Invalid max width provided. Please use a value between sm and 7xl, or full.")
	}
	c.maxWidth = &width
	return c
}

// Fullscreen sets whether the modal fills the screen, without the margin, radius, and border
// around its panel.
func (c *Config) Fullscreen(enabled ...bool) *Config {
	c.fullscreen = flag(enabled)
	return c
}

// FullscreenBelow sets the Tailwind breakpoint below which the modal fills the screen, from sm
// to 2xl. It panics for any other breakpoint.
func (c *Config) FullscreenBelow(breakpoint string) *Config {
	c.fullscreenBelow = checkBreakpoint(breakpoint)
	return c
}

// WithoutFullscreenBelow makes the modal never fill the screen, whatever its width.
func (c *Config) WithoutFullscreenBelow() *Config {
	c.fullscreenBelow = false
	return c
}

// SwipeToClose sets whether swiping a slideover toward its edge, or a bottom sheet down, closes
// it on touch screens.
func (c *Config) SwipeToClose(enabled ...bool) *Config {
	c.swipeToClose = flag(enabled)
	return c
}

// SheetBelow sets the Tailwind breakpoint below which the modal shows as a bottom sheet, from sm
// to 2xl. It panics for any other breakpoint.
func (c *Config) SheetBelow(breakpoint string) *Config {
	c.sheetBelow = checkBreakpoint(breakpoint)
	return c
}

// WithoutSheetBelow makes the modal never show as a bottom sheet, whatever its width.
func (c *Config) WithoutSheetBelow() *Config {
	c.sheetBelow = false
	return c
}

// ReloadOnClose sets whether the modal reloads the modal beneath it, or the page, once the user
// closes it. Without an argument, it reloads.
func (c *Config) ReloadOnClose(enabled ...bool) *Config {
	c.reloadOnClose = *flag(enabled)
	return c
}

// ReloadOnCloseAll reloads every open URL-backed modal and the base page once this modal closes.
func (c *Config) ReloadOnCloseAll() *Config {
	reload := c.reloadProps()
	reload.All = true
	c.reloadOnClose = reload
	return c
}

// CloseOnReloadError closes a reloaded modal when its request returns one of these HTTP statuses.
// It applies to reloads triggered by this modal closing. The base page keeps its usual error handling.
func (c *Config) CloseOnReloadError(statuses ...int) *Config {
	reload := c.reloadProps()
	reload.CloseOnError = statuses
	c.reloadOnClose = reload
	return c
}

// ReloadOnCloseOnly reloads only these props of the modal beneath, or of the page, once the user
// closes the modal, like a partial reload.
func (c *Config) ReloadOnCloseOnly(props ...string) *Config {
	reload := c.reloadProps()
	reload.Only = props
	c.reloadOnClose = reload
	return c
}

// ReloadOnCloseExcept reloads every prop of the modal beneath, or of the page, except these once
// the user closes the modal.
func (c *Config) ReloadOnCloseExcept(props ...string) *Config {
	reload := c.reloadProps()
	reload.Except = props
	c.reloadOnClose = reload
	return c
}

// reloadProps holds the options of a reload triggered by a modal closing.
type reloadProps struct {
	All          bool     `json:"all,omitzero"`
	Only         []string `json:"only,omitempty"`
	Except       []string `json:"except,omitempty"`
	CloseOnError []int    `json:"closeOnError,omitempty"`
}

// reloadProps returns the props the modal reloads beneath it so far, to set more of them.
func (c *Config) reloadProps() *reloadProps {
	if reload, ok := c.reloadOnClose.(*reloadProps); ok {
		return reload
	}

	return &reloadProps{}
}

// partClass holds the classes of one part of a modal.
type partClass struct {
	part    string
	classes string
}

// PartClass sets the classes of a part of the modal, such as "panel", "title", or "footer". They
// win over the default classes of the part. Empty classes remove the part's classes.
func (c *Config) PartClass(part, classes string) *Config {
	classes = strings.TrimSpace(classes)
	index := slices.IndexFunc(c.partClasses, func(p partClass) bool { return p.part == part })

	switch {
	case index >= 0 && classes == "":
		c.partClasses = slices.Delete(c.partClasses, index, index+1)
	case index >= 0:
		c.partClasses[index].classes = classes
	case classes != "":
		c.partClasses = append(c.partClasses, partClass{part, classes})
	}
	return c
}

// PartClasses sets the classes of several parts of the modal, by part, in the order of the parts'
// names.
func (c *Config) PartClasses(classes map[string]string) *Config {
	for _, part := range slices.Sorted(maps.Keys(classes)) {
		c.PartClass(part, classes[part])
	}
	return c
}

// WithoutPartClass removes the classes of a part of the modal, so it keeps its default classes.
func (c *Config) WithoutPartClass(part string) *Config {
	return c.PartClass(part, "")
}

// Position sets where the modal sits on the screen. [Config.Top], [Config.Center],
// [Config.Bottom], [Config.Left], and [Config.Right] are shortcuts for it.
func (c *Config) Position(position Position) *Config {
	c.position = &position
	return c
}

// Bottom places the modal or slideover at the bottom of the screen.
func (c *Config) Bottom() *Config { return c.Position(PositionBottom) }

// Center places the modal in the middle of the screen.
func (c *Config) Center() *Config { return c.Position(PositionCenter) }

// Left places the slideover at the left side of the screen.
func (c *Config) Left() *Config { return c.Position(PositionLeft) }

// Right places the slideover at the right side of the screen.
func (c *Config) Right() *Config { return c.Position(PositionRight) }

// Top places the modal or slideover at the top of the screen.
func (c *Config) Top() *Config { return c.Position(PositionTop) }

// Stack sets how the modal looks while another modal is open above it, such as cascade, dim,
// hide, blur, or the name of a stack style of your own.
func (c *Config) Stack(stack string) *Config {
	c.stack = &stack
	return c
}

// Role sets the role of the dialog, such as [RoleAlertDialog] for an urgent message that needs a
// response.
func (c *Config) Role(role Role) *Config {
	c.role = &role
	return c
}

// Scroll sets what scrolls once the modal is taller than the screen, the screen around it or only
// its body.
func (c *Config) Scroll(scroll Scroll) *Config {
	c.scroll = &scroll
	return c
}

// MarshalJSON encodes the options with the keys of the frontend's config option, in the order
// Laravel PHP writes them.
func (c *Config) MarshalJSON() ([]byte, error) {
	return json.Marshal(struct {
		Type                *string   `json:"type"`
		Modal               bool      `json:"modal"`
		Slideover           bool      `json:"slideover"`
		CloseButton         *bool     `json:"closeButton"`
		CloseExplicitly     *bool     `json:"closeExplicitly"`
		CloseOnClickOutside *bool     `json:"closeOnClickOutside"`
		CloseOnEscape       *bool     `json:"closeOnEscape"`
		InitialFocus        *string   `json:"initialFocus"`
		FinalFocus          *string   `json:"finalFocus"`
		Blocking            *bool     `json:"blocking"`
		MaxWidth            *string   `json:"maxWidth"`
		PartClasses         any       `json:"partClasses"`
		Position            *Position `json:"position"`
		Stack               *string   `json:"stack"`
		Role                *Role     `json:"role"`
		Scroll              *Scroll   `json:"scroll"`
		Fullscreen          *bool     `json:"fullscreen"`
		FullscreenBelow     any       `json:"fullscreenBelow"`
		SwipeToClose        *bool     `json:"swipeToClose"`
		SheetBelow          any       `json:"sheetBelow"`
		ReloadOnClose       any       `json:"reloadOnClose"`
	}{
		c.kind,
		c.kind != nil && *c.kind == "modal",
		c.kind != nil && *c.kind == "slideover",
		c.closeButton,
		c.closeExplicitly,
		c.closeOnClickOutside,
		c.closeOnEscape,
		c.initialFocus,
		c.finalFocus,
		c.blocking,
		c.maxWidth,
		c.encodedPartClasses(),
		c.position,
		c.stack,
		c.role,
		c.scroll,
		c.fullscreen,
		c.fullscreenBelow,
		c.swipeToClose,
		c.sheetBelow,
		c.reloadOnClose,
	})
}

// encodedPartClasses returns the classes of the parts as an object in the order they were set, or
// nil when no part has classes.
func (c *Config) encodedPartClasses() any {
	if len(c.partClasses) == 0 {
		return nil
	}
	var buffer bytes.Buffer
	encoder := jsontext.NewEncoder(&buffer)
	encoder.WriteToken(jsontext.BeginObject)
	for _, p := range c.partClasses {
		encoder.WriteToken(jsontext.String(p.part))
		encoder.WriteToken(jsontext.String(p.classes))
	}
	encoder.WriteToken(jsontext.EndObject)
	return jsontext.Value(bytes.TrimSpace(buffer.Bytes()))
}

// Visit holds the options of a modal visit, built on the server, such as for the row actions of a
// table. Create one with [NewVisit]:
//
//	visit := modal.NewVisit().
//		Navigate().
//		Config(modal.NewConfig().Slideover())
//
// It encodes as the options of the frontend's visitModal function. An option you don't set
// encodes as null, so the visit keeps the frontend's default for it.
type Visit struct {
	method                 *string
	navigate               *bool
	replace                *bool
	data                   map[string]any
	headers                map[string]string
	config                 *Config
	queryStringArrayFormat *QueryStringArrayFormat
	progress               any
	instant                *bool
}

// NewVisit returns options that keep every frontend default.
func NewVisit() *Visit {
	return &Visit{}
}

// Method sets the HTTP method of the visit, such as "post".
func (v *Visit) Method(method string) *Visit {
	v.method = &method
	return v
}

// Navigate sets whether the modal URL shows in the address bar, with a history entry of its own.
// Without an argument, it does.
func (v *Visit) Navigate(enabled ...bool) *Visit {
	v.navigate = flag(enabled)
	return v
}

// Replace sets whether the modal replaces the modal it is opened from.
func (v *Visit) Replace(enabled ...bool) *Visit {
	v.replace = flag(enabled)
	return v
}

// Instant sets whether the modal opens at once with a loading panel, and shows its page once the
// server responds.
func (v *Visit) Instant(enabled ...bool) *Visit {
	v.instant = flag(enabled)
	return v
}

// ProgressDelay sets how long the visit waits before it shows the progress bar.
func (v *Visit) ProgressDelay(delay time.Duration) *Visit {
	v.progress = map[string]int64{"delay": delay.Milliseconds()}
	return v
}

// WithoutProgress hides the progress bar for the visit.
func (v *Visit) WithoutProgress() *Visit {
	v.progress = false
	return v
}

// Data sets the data to send with the visit. Empty data encodes as null.
func (v *Visit) Data(data map[string]any) *Visit {
	v.data = data
	return v
}

// Headers sets the headers to send with the visit. Empty headers encode as null.
func (v *Visit) Headers(headers map[string]string) *Visit {
	v.headers = headers
	return v
}

// Config sets the options of the modal the visit opens.
func (v *Visit) Config(config *Config) *Visit {
	v.config = config
	return v
}

// QueryStringArrayFormat sets how the arrays in the query string of the visit are written.
func (v *Visit) QueryStringArrayFormat(format QueryStringArrayFormat) *Visit {
	v.queryStringArrayFormat = &format
	return v
}

// MarshalJSON encodes the options with the keys of the frontend's visitModal options, in the
// order Laravel PHP writes them.
func (v *Visit) MarshalJSON() ([]byte, error) {
	return json.Marshal(struct {
		Method                 *string                 `json:"method"`
		Navigate               *bool                   `json:"navigate"`
		Replace                *bool                   `json:"replace"`
		Data                   any                     `json:"data"`
		Headers                any                     `json:"headers"`
		Config                 *Config                 `json:"config"`
		QueryStringArrayFormat *QueryStringArrayFormat `json:"queryStringArrayFormat"`
		Progress               any                     `json:"progress"`
		Instant                *bool                   `json:"instant"`
	}{
		v.method,
		v.navigate,
		v.replace,
		orNull(v.data),
		orNull(v.headers),
		v.config,
		v.queryStringArrayFormat,
		v.progress,
		v.instant,
	}, json.Deterministic(true))
}

// flag returns the value a variadic flag sets: true without an argument.
func flag(enabled []bool) *bool {
	return new(len(enabled) == 0 || enabled[0])
}

// checkBreakpoint returns the breakpoint, and panics for one outside Tailwind's sm to 2xl.
func checkBreakpoint(breakpoint string) string {
	if !slices.Contains(breakpoints, breakpoint) {
		panic("Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl.")
	}

	return breakpoint
}

// orNull returns nil for an empty map, which encodes as null, as Laravel PHP sends blank data.
func orNull[M ~map[K]V, K comparable, V any](m M) any {
	if len(m) == 0 {
		return nil
	}

	return m
}
