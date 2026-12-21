use serde::{Serialize, Serializer};

/// Whether a modal opens as a modal or as a slideover.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ModalType {
    /// A dialog in the middle of the screen.
    Modal,
    /// A panel that slides in from the side of the screen.
    Slideover,
}

/// Where a modal or slideover sits on the screen.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ModalPosition {
    /// At the bottom of the screen.
    Bottom,
    /// In the middle of the screen.
    Center,
    /// At the left side of the screen, for slideovers.
    Left,
    /// At the right side of the screen, for slideovers.
    Right,
    /// At the top of the screen.
    Top,
}

/// The role of a modal's dialog element, which tells screen readers what kind of dialog it is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ModalRole {
    /// An urgent message that needs a response, such as a confirmation.
    AlertDialog,
    /// A regular dialog.
    Dialog,
}

/// What scrolls once a modal is taller than the screen.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum ModalScroll {
    /// Only the modal's body, so its header and footer stay in view.
    Inside,
    /// The screen around the modal, along with the whole modal.
    Outside,
}

/// The widths that `max_width` accepts, from Tailwind's `sm` to `7xl`, and `full`.
const MAX_WIDTHS: [&str; 11] = [
    "sm", "md", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "full",
];

/// The Tailwind breakpoints that `fullscreen_below` and `sheet_below` accept.
const BREAKPOINTS: [&str; 5] = ["sm", "md", "lg", "xl", "2xl"];

/// Whether a modal reloads beneath it once it closes, and the options of that reload.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(untagged)]
enum ReloadOnClose {
    Toggle(bool),
    Options(ReloadOptions),
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
struct ReloadOptions {
    #[serde(skip_serializing_if = "Option::is_none")]
    all: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    only: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    except: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    close_on_error: Option<Vec<u16>>,
}

/// The width below which a modal fills the screen or shows as a sheet: a breakpoint, or never.
#[derive(Debug, Clone, PartialEq, Eq)]
enum Below {
    Breakpoint(String),
    Never,
}

impl Below {
    #[track_caller]
    fn breakpoint(breakpoint: &str) -> Self {
        assert!(
            BREAKPOINTS.contains(&breakpoint),
            "Invalid breakpoint provided. Please use sm, md, lg, xl, or 2xl."
        );

        Self::Breakpoint(breakpoint.to_owned())
    }
}

impl Serialize for Below {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::Breakpoint(breakpoint) => serializer.serialize_str(breakpoint),
            Self::Never => serializer.serialize_bool(false),
        }
    }
}

/// The options of a single modal, built on the server: its type, how it closes and how it
/// looks.
///
/// It serializes to the `config` option of the frontend's `visitModal` function. An option you
/// don't set serializes as `null`, so the modal keeps the frontend's default for it:
///
/// ```
/// use inertiaui_modal::ModalConfig;
///
/// let config = ModalConfig::new()
///     .slideover()
///     .max_width("xl")
///     .left();
/// ```
///
/// The `bool` options override the frontend's configuration either way, so they take the value
/// to send.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
#[must_use]
pub struct ModalConfig {
    kind: Option<ModalType>,
    close_button: Option<bool>,
    close_explicitly: Option<bool>,
    close_on_click_outside: Option<bool>,
    close_on_escape: Option<bool>,
    initial_focus: Option<String>,
    final_focus: Option<String>,
    blocking: Option<bool>,
    max_width: Option<String>,
    part_classes: Vec<(String, String)>,
    position: Option<ModalPosition>,
    stack: Option<String>,
    role: Option<ModalRole>,
    scroll: Option<ModalScroll>,
    fullscreen: Option<bool>,
    fullscreen_below: Option<Below>,
    swipe_to_close: Option<bool>,
    sheet_below: Option<Below>,
    reload_on_close: Option<ReloadOnClose>,
}

impl ModalConfig {
    /// Options that keep every frontend default.
    pub fn new() -> Self {
        Self::default()
    }

    /// Open as a modal.
    pub fn modal(mut self) -> Self {
        self.kind = Some(ModalType::Modal);
        self
    }

    /// Open as a slideover.
    pub fn slideover(mut self) -> Self {
        self.kind = Some(ModalType::Slideover);
        self
    }

    /// Show or hide the close button.
    pub fn close_button(mut self, show: bool) -> Self {
        self.close_button = Some(show);
        self
    }

    /// Whether the modal closes only through an explicit action, so neither a click outside it
    /// nor the `Esc` key closes it.
    pub fn close_explicitly(mut self, explicitly: bool) -> Self {
        self.close_explicitly = Some(explicitly);
        self
    }

    /// Whether a click outside the modal closes it.
    pub fn close_on_click_outside(mut self, close: bool) -> Self {
        self.close_on_click_outside = Some(close);
        self
    }

    /// Whether the `Esc` key closes the modal. [`close_explicitly`](Self::close_explicitly) wins
    /// over it.
    pub fn close_on_escape(mut self, close: bool) -> Self {
        self.close_on_escape = Some(close);
        self
    }

    /// Set the CSS selector of the element in the modal to focus once it opens.
    pub fn initial_focus(mut self, selector: impl Into<String>) -> Self {
        self.initial_focus = Some(selector.into());
        self
    }

    /// Set the CSS selector of the element on the page to focus once the modal closes.
    pub fn final_focus(mut self, selector: impl Into<String>) -> Self {
        self.final_focus = Some(selector.into());
        self
    }

    /// Whether the modal blocks the page beneath it. A modal that doesn't block leaves the page
    /// usable.
    pub fn blocking(mut self, blocking: bool) -> Self {
        self.blocking = Some(blocking);
        self
    }

    /// Set the maximum width with Tailwind's names, from `sm` to `7xl`, or `full` to span the
    /// width of the screen.
    ///
    /// # Panics
    ///
    /// Panics when the width isn't one of `sm`, `md`, `lg`, `xl`, `2xl` through `7xl`, and
    /// `full`.
    #[track_caller]
    pub fn max_width(mut self, width: &str) -> Self {
        assert!(
            MAX_WIDTHS.contains(&width),
            "Invalid max width provided. Please use a value between sm and 7xl, or full."
        );

        self.max_width = Some(width.to_owned());
        self
    }

    /// Whether the modal fills the screen, without the margin, radius, and border around its
    /// panel.
    pub fn fullscreen(mut self, fullscreen: bool) -> Self {
        self.fullscreen = Some(fullscreen);
        self
    }

    /// Make the modal fill the screen below a Tailwind breakpoint, from `sm` to `2xl`.
    ///
    /// # Panics
    ///
    /// Panics when the breakpoint isn't one of `sm`, `md`, `lg`, `xl`, and `2xl`.
    #[track_caller]
    pub fn fullscreen_below(mut self, breakpoint: &str) -> Self {
        self.fullscreen_below = Some(Below::breakpoint(breakpoint));
        self
    }

    /// Keep the modal from filling the screen at any width, even when the frontend's
    /// configuration sets a breakpoint for every modal. It sends `false` for `fullscreenBelow`.
    pub fn without_fullscreen_below(mut self) -> Self {
        self.fullscreen_below = Some(Below::Never);
        self
    }

    /// Whether swiping the slideover toward its edge, or a bottom sheet down, closes it on touch
    /// screens.
    pub fn swipe_to_close(mut self, swipe: bool) -> Self {
        self.swipe_to_close = Some(swipe);
        self
    }

    /// Show the modal or slideover as a bottom sheet below a Tailwind breakpoint, from `sm` to
    /// `2xl`.
    ///
    /// # Panics
    ///
    /// Panics when the breakpoint isn't one of `sm`, `md`, `lg`, `xl`, and `2xl`.
    #[track_caller]
    pub fn sheet_below(mut self, breakpoint: &str) -> Self {
        self.sheet_below = Some(Below::breakpoint(breakpoint));
        self
    }

    /// Keep the modal from showing as a sheet at any width, even when the frontend's
    /// configuration sets a breakpoint for every modal. It sends `false` for `sheetBelow`.
    pub fn without_sheet_below(mut self) -> Self {
        self.sheet_below = Some(Below::Never);
        self
    }

    /// Whether the modal reloads the modal beneath it, or the page, once the user closes it.
    pub fn reload_on_close(mut self, reload: bool) -> Self {
        self.reload_on_close = Some(ReloadOnClose::Toggle(reload));
        self
    }

    /// Reload every open URL-backed modal and the base page once this modal closes.
    pub fn reload_on_close_all(self) -> Self {
        self.with_reload_options(|options| options.all = Some(true))
    }

    /// Close a reloaded modal when its request returns one of these HTTP statuses. Applies to
    /// reloads triggered by this modal closing. The base page keeps its usual error handling.
    pub fn close_on_reload_error(self, statuses: impl IntoIterator<Item = u16>) -> Self {
        self.with_reload_options(|options| {
            options.close_on_error = Some(statuses.into_iter().collect());
        })
    }

    /// Reload only these props of the modal beneath, or of the page, once the user closes the
    /// modal, like a partial reload.
    ///
    /// ```
    /// use inertiaui_modal::ModalConfig;
    ///
    /// let config = ModalConfig::new().reload_on_close_only(["invoices", "total"]);
    /// ```
    pub fn reload_on_close_only<S: Into<String>>(self, props: impl IntoIterator<Item = S>) -> Self {
        self.with_reload_options(|options| {
            options.only = Some(props.into_iter().map(Into::into).collect());
        })
    }

    /// Reload every prop of the modal beneath, or of the page, except these once the user closes
    /// the modal.
    pub fn reload_on_close_except<S: Into<String>>(
        self,
        props: impl IntoIterator<Item = S>,
    ) -> Self {
        self.with_reload_options(|options| {
            options.except = Some(props.into_iter().map(Into::into).collect());
        })
    }

    fn with_reload_options(mut self, configure: impl FnOnce(&mut ReloadOptions)) -> Self {
        let mut options = match self.reload_on_close {
            Some(ReloadOnClose::Options(options)) => options,
            _ => ReloadOptions::default(),
        };

        configure(&mut options);
        self.reload_on_close = Some(ReloadOnClose::Options(options));
        self
    }

    /// Set the classes of a part of the modal, such as `panel`, `title`, or `footer`. They win
    /// over the default classes of the part. Empty classes remove the part's classes.
    pub fn part_class(mut self, part: impl Into<String>, classes: impl AsRef<str>) -> Self {
        let part = part.into();
        let classes = classes.as_ref().trim();
        let index = self.part_classes.iter().position(|(name, _)| *name == part);

        match (index, classes.is_empty()) {
            (Some(index), true) => {
                self.part_classes.remove(index);
            }
            (Some(index), false) => self.part_classes[index].1 = classes.to_owned(),
            (None, false) => self.part_classes.push((part, classes.to_owned())),
            (None, true) => {}
        }

        self
    }

    /// Set the classes of several parts of the modal, by part.
    ///
    /// ```
    /// use inertiaui_modal::ModalConfig;
    ///
    /// let config = ModalConfig::new().part_classes([("panel", "p-8"), ("title", "text-xl")]);
    /// ```
    pub fn part_classes<P, C>(self, classes: impl IntoIterator<Item = (P, C)>) -> Self
    where
        P: Into<String>,
        C: AsRef<str>,
    {
        classes.into_iter().fold(self, |config, (part, classes)| {
            config.part_class(part, classes)
        })
    }

    /// Remove the classes of a part of the modal, so it keeps its default classes.
    pub fn without_part_class(self, part: impl Into<String>) -> Self {
        self.part_class(part, "")
    }

    /// Set where the modal sits on the screen.
    pub fn position(mut self, position: ModalPosition) -> Self {
        self.position = Some(position);
        self
    }

    /// Set how the modal looks while another modal is open above it: `cascade`, `dim`, `hide`,
    /// `blur`, or the name of a stack style of your own.
    pub fn stack(mut self, style: impl Into<String>) -> Self {
        self.stack = Some(style.into());
        self
    }

    /// Set the role of the dialog. An alert dialog interrupts the user with an urgent message
    /// that needs a response, such as a confirmation.
    pub fn role(mut self, role: ModalRole) -> Self {
        self.role = Some(role);
        self
    }

    /// Set what scrolls once the modal is taller than the screen: the screen around the modal,
    /// or only its body, so the header and footer stay in view.
    pub fn scroll(mut self, scroll: ModalScroll) -> Self {
        self.scroll = Some(scroll);
        self
    }

    /// Place the modal, or the slideover, at the bottom of the screen.
    pub fn bottom(self) -> Self {
        self.position(ModalPosition::Bottom)
    }

    /// Place the modal in the middle of the screen.
    pub fn center(self) -> Self {
        self.position(ModalPosition::Center)
    }

    /// Place the slideover at the left side of the screen.
    pub fn left(self) -> Self {
        self.position(ModalPosition::Left)
    }

    /// Place the slideover at the right side of the screen.
    pub fn right(self) -> Self {
        self.position(ModalPosition::Right)
    }

    /// Place the modal, or the slideover, at the top of the screen.
    pub fn top(self) -> Self {
        self.position(ModalPosition::Top)
    }
}

/// The classes of the parts of a modal, as an object in the order they were set.
struct PartClasses<'a>(&'a [(String, String)]);

impl Serialize for PartClasses<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.collect_map(self.0.iter().map(|(part, classes)| (part, classes)))
    }
}

impl Serialize for ModalConfig {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        #[derive(Serialize)]
        #[serde(rename_all = "camelCase")]
        struct Config<'a> {
            #[serde(rename = "type")]
            kind: Option<ModalType>,
            modal: bool,
            slideover: bool,
            close_button: Option<bool>,
            close_explicitly: Option<bool>,
            close_on_click_outside: Option<bool>,
            close_on_escape: Option<bool>,
            initial_focus: Option<&'a str>,
            final_focus: Option<&'a str>,
            blocking: Option<bool>,
            max_width: Option<&'a str>,
            part_classes: Option<PartClasses<'a>>,
            position: Option<ModalPosition>,
            stack: Option<&'a str>,
            role: Option<ModalRole>,
            scroll: Option<ModalScroll>,
            fullscreen: Option<bool>,
            fullscreen_below: Option<&'a Below>,
            swipe_to_close: Option<bool>,
            sheet_below: Option<&'a Below>,
            reload_on_close: Option<&'a ReloadOnClose>,
        }

        Config {
            kind: self.kind,
            modal: self.kind == Some(ModalType::Modal),
            slideover: self.kind == Some(ModalType::Slideover),
            close_button: self.close_button,
            close_explicitly: self.close_explicitly,
            close_on_click_outside: self.close_on_click_outside,
            close_on_escape: self.close_on_escape,
            initial_focus: self.initial_focus.as_deref(),
            final_focus: self.final_focus.as_deref(),
            blocking: self.blocking,
            max_width: self.max_width.as_deref(),
            part_classes: (!self.part_classes.is_empty())
                .then_some(PartClasses(&self.part_classes)),
            position: self.position,
            stack: self.stack.as_deref(),
            role: self.role,
            scroll: self.scroll,
            fullscreen: self.fullscreen,
            fullscreen_below: self.fullscreen_below.as_ref(),
            swipe_to_close: self.swipe_to_close,
            sheet_below: self.sheet_below.as_ref(),
            reload_on_close: self.reload_on_close.as_ref(),
        }
        .serialize(serializer)
    }
}
