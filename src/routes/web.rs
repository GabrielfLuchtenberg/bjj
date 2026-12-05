use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::http::middleware::PreventRequestForgery;
use laravel::prelude::*;

use crate::http::handlers::{journal_history, sessions, training_entries, welcome};

pub fn routes(route: &mut Router) {
    route.get("/", welcome::show);

    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", sessions::create);
        route.post("/login", sessions::store);
        route.get("/register", sessions::register);
        route.post("/register", sessions::store_registration);
    });

    route.middleware(Authenticate).group(|route| {
        route.post("/logout", sessions::destroy);
        route.get("/journal", training_entries::index);
        route.get("/journal/new", training_entries::create);
        route.post("/journal", training_entries::store);
        route.get("/journal/{id}/edit", training_entries::edit);
        route.put("/journal/{id}", training_entries::update);
        route.delete("/journal/history", journal_history::destroy);
        route.delete("/journal/{id}", training_entries::destroy);
    });

    route
        .fallback(async || laravel::abort(404))
        .without_middleware::<PreventRequestForgery>();
}
