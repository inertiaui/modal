//! Compiles every `rust [Laravel Rust]` example in `docs/`, which `build.rs` extracts.

include!(concat!(env!("OUT_DIR"), "/documentation.rs"));

// The application's models and handlers, which the examples use by name.

pub mod models {
    use laravel::model::{Faker, IntoCreate, create, factory, model};
    use laravel::time::Timestamp;

    #[model]
    pub struct User {
        pub id: i64,
        pub name: String,
        pub email: String,
        pub created_at: Timestamp,
        pub updated_at: Timestamp,
    }

    #[factory(User)]
    pub struct UserFactory;

    impl UserFactory {
        fn definition(fake: &mut Faker) -> impl IntoCreate<User> {
            create!(User {
                name: fake.name(),
                email: fake.unique().email(),
            })
        }
    }

    #[model]
    pub struct Role {
        pub id: i64,
        pub name: String,
    }

    #[model]
    pub struct Invoice {
        pub id: i64,
        pub number: String,
        pub customer_id: i64,
    }

    #[model]
    pub struct InvoiceLine {
        pub id: i64,
        pub invoice_id: i64,
        pub description: String,
    }

    #[model]
    pub struct Payment {
        pub id: i64,
        pub invoice_id: i64,
        pub amount: i64,
    }

    #[model]
    pub struct Refund {
        pub id: i64,
        pub invoice_id: i64,
        pub amount: i64,
    }

    #[model]
    pub struct Customer {
        pub id: i64,
        pub name: String,
    }

    #[model]
    pub struct Team {
        pub id: i64,
        pub name: String,
    }

    #[model]
    pub struct Member {
        pub id: i64,
        pub team_id: i64,
        pub name: String,
    }
}

pub mod http {
    pub mod handlers {
        pub mod dashboard {
            pub async fn index() -> laravel::inertia::Page {
                laravel::inertia::render("Dashboard", ())
            }
        }

        pub mod roles {
            pub async fn create() -> inertiaui_modal::Modal {
                inertiaui_modal::modal("Roles/Create", ())
            }
        }

        pub mod users {
            use crate::models::User;

            pub async fn index() -> laravel::inertia::Page {
                laravel::inertia::render("Users/Index", ())
            }

            pub async fn edit(user: User) -> inertiaui_modal::Modal {
                inertiaui_modal::modal("Users/Edit", laravel::inertia::props! { user })
            }
        }
    }
}

// `#[laravel::test]` builds the application with `app::testing::create`, as in a new application.
extern crate self as app;

pub mod testing {
    pub fn create() -> laravel::Application {
        unimplemented!("the examples only compile")
    }
}
