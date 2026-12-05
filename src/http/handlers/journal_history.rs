use laravel::auth::Authenticated;
use laravel::prelude::*;

use super::training_entries;
use crate::models::{TrainingEntry, User};

pub async fn destroy(user: Authenticated<User>) -> laravel::Result<Redirect> {
    if !laravel::config().app.env.is_local() {
        return Err(laravel::abort(404));
    }

    TrainingEntry::discard_all(user.id).await?;

    Ok(redirect!(training_entries::index))
}
