use std::time::Duration;

use serde::{Serialize, Serializer};
use serde_json::{Map, Value};

use crate::ModalConfig;

/// How the frontend writes arrays in the query string of a `GET` visit.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum QueryStringArrayFormat {
    /// `ids[]=1&ids[]=2`
    Brackets,
    /// `ids[0]=1&ids[1]=2`
    Indices,
}

/// The progress bar of a modal visit.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Progress {
    Hidden,
    Delay(Duration),
}

impl Serialize for Progress {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::Hidden => serializer.serialize_bool(false),
            Self::Delay(delay) => {
                let mut options = Map::new();
                options.insert(
                    "delay".into(),
                    u64::try_from(delay.as_millis()).unwrap_or(u64::MAX).into(),
                );
                options.serialize(serializer)
            }
        }
    }
}

/// How a modal opens, built on the server, such as for the row actions of a table.
///
/// It serializes to the options of the frontend's `visitModal` function, so you may pass it to a
/// page as a prop. An option you don't set serializes as `null`, so the visit keeps the
/// frontend's default for it:
///
/// ```
/// use inertiaui_modal::{ModalConfig, ModalVisit};
///
/// let visit = ModalVisit::new()
///     .navigate(true)
///     .config(
///         ModalConfig::new()
///             .slideover()
///             .max_width("xl"),
///     );
/// ```
#[derive(Debug, Clone, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
#[must_use]
pub struct ModalVisit {
    method: Option<String>,
    navigate: Option<bool>,
    replace: Option<bool>,
    data: Option<Value>,
    headers: Option<Map<String, Value>>,
    config: Option<ModalConfig>,
    query_string_array_format: Option<QueryStringArrayFormat>,
    progress: Option<Progress>,
    instant: Option<bool>,
}

impl ModalVisit {
    /// A visit that keeps every frontend default.
    pub fn new() -> Self {
        Self::default()
    }

    /// Set the HTTP method of the visit, such as `"post"`.
    pub fn method(mut self, method: impl Into<String>) -> Self {
        self.method = Some(method.into());
        self
    }

    /// Whether the modal URL shows in the address bar while the modal is open.
    pub fn navigate(mut self, navigate: bool) -> Self {
        self.navigate = Some(navigate);
        self
    }

    /// Whether the modal replaces the modal it is opened from, instead of stacking on top of it.
    pub fn replace(mut self, replace: bool) -> Self {
        self.replace = Some(replace);
        self
    }

    /// Whether the modal opens at once with a loading panel, and shows its page once the server
    /// responds.
    pub fn instant(mut self, instant: bool) -> Self {
        self.instant = Some(instant);
        self
    }

    /// Hide the progress bar for the visit.
    pub fn without_progress(mut self) -> Self {
        self.progress = Some(Progress::Hidden);
        self
    }

    /// Show the progress bar once the visit takes longer than `delay`.
    pub fn progress_delay(mut self, delay: Duration) -> Self {
        self.progress = Some(Progress::Delay(delay));
        self
    }

    /// Set the data to send with the visit. Data that serializes to nothing, such as an empty
    /// map, sends no data.
    ///
    /// # Panics
    ///
    /// Panics when the data can't be serialized as JSON, such as a map with keys that aren't
    /// strings.
    #[track_caller]
    pub fn data(mut self, data: impl Serialize) -> Self {
        let data = serde_json::to_value(data).expect("the modal visit's data serializes as JSON");
        let empty = match &data {
            Value::Null => true,
            Value::Array(items) => items.is_empty(),
            Value::Object(fields) => fields.is_empty(),
            _ => false,
        };

        self.data = (!empty).then_some(data);
        self
    }

    /// Set the headers to send with the visit. No headers sends none.
    pub fn headers<K, V>(mut self, headers: impl IntoIterator<Item = (K, V)>) -> Self
    where
        K: Into<String>,
        V: Into<String>,
    {
        let headers: Map<String, Value> = headers
            .into_iter()
            .map(|(name, value)| (name.into(), Value::String(value.into())))
            .collect();

        self.headers = (!headers.is_empty()).then_some(headers);
        self
    }

    /// Set the options of the modal itself.
    pub fn config(mut self, config: ModalConfig) -> Self {
        self.config = Some(config);
        self
    }

    /// Set how arrays are written in the query string of a `GET` visit.
    pub fn query_string_array_format(mut self, format: QueryStringArrayFormat) -> Self {
        self.query_string_array_format = Some(format);
        self
    }
}
