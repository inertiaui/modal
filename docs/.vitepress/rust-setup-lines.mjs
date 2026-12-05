// rust/examples/laravel/build.rs compiles each Rust example with its `# ` setup lines, as rustdoc does.
// The docs site and its LLM exports leave them out. Fences in list items are indented.
export const hideRustSetupLines = (markdown) => markdown.replace(/^( *)```rust.*\n[\s\S]*?^\1```/gm, (fence) => fence.replace(/^ *#(?: .*)?\n/gm, ''))
