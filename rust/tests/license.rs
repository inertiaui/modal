//! The published crate only holds the files in `rust/`, so it keeps a copy of the repository's
//! license.

use std::fs;
use std::path::Path;

#[test]
fn the_license_matches_the_repository() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));

    // The packaged crate has no repository around it.
    let Ok(repository) = fs::read_to_string(root.join("../LICENSE.md")) else {
        return;
    };

    let license = fs::read_to_string(root.join("LICENSE.md")).unwrap();

    assert!(
        license == repository,
        "LICENSE.md differs from the repository's LICENSE.md, so copy it again"
    );
}
