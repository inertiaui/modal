// rust/examples/laravel/build.rs and go/examples/docs/documentation_test.go compile each Rust and Go
// example with its `# ` setup lines, as rustdoc does. The docs site and its LLM exports leave them
// out. Fences in list items are indented.
export const hideSetupLines = (markdown) => markdown.replace(/^( *)```(?:rust|go)\b.*\n[\s\S]*?^\1```/gm, (fence) => fence.replace(/^ *#(?: .*)?\n/gm, ''))
