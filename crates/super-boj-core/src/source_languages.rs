use std::{collections::BTreeMap, sync::OnceLock};

use crate::runner::LANGUAGES;

pub fn filenames() -> &'static BTreeMap<String, String> {
    static FILENAMES: OnceLock<BTreeMap<String, String>> = OnceLock::new();
    FILENAMES.get_or_init(|| {
        let mut files: BTreeMap<String, String> = serde_json::from_str(include_str!(
            "../../../packages/protocol/boj-source-languages.json"
        ))
        .expect("invalid BOJ source language catalog");
        files.extend(
            LANGUAGES
                .into_iter()
                .map(|language| (language.as_str().to_owned(), language.filename().to_owned())),
        );
        files
    })
}

pub fn filenames_json() -> &'static str {
    static JSON: OnceLock<String> = OnceLock::new();
    JSON.get_or_init(|| {
        serde_json::to_string(filenames()).expect("serialize source language catalog")
    })
}
