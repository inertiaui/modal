//! Compiles every `rust [Laravel Rust]` example in `docs/`, which `build.rs` extracts.

include!(concat!(env!("OUT_DIR"), "/documentation.rs"));
