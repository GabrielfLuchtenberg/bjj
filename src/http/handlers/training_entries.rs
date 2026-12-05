use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::db;
use laravel::inertia::{self, Page, props};
use laravel::model::{create, update};
use laravel::pagination::CursorPaginator;
use laravel::prelude::*;
use laravel::time::civil::Date;

use laravel::validation::invalid;
use serde::Serialize;

use crate::models::{TrainingEntry, TryItem, User};

#[laravel::input]
#[validate(authenticated)]
pub struct EntryInput {
    #[validate(required, date)]
    trained_on: Date,
    #[validate(required, max_length(10_000))]
    note: String,
    #[serde(default)]
    #[validate(max_items(20), each(required, max_length(2_000)))]
    new_items: Vec<String>,
    #[serde(default)]
    #[validate(max_items(1_000), distinct)]
    tried_item_ids: Vec<u64>,
}

const HISTORY_PAGE_SIZE: u64 = 20;

#[derive(Serialize)]
struct HistoryEntry {
    #[serde(flatten)]
    entry: TrainingEntry,
    added_items: Vec<String>,
    tried_items: Vec<String>,
}

#[laravel::auth::page(home)]
pub async fn index(user: Authenticated<User>) -> Page {
    let user_id = user.id;

    inertia::render(
        "Journal",
        props! {
            entries => inertia::scroll_with(async move || history_page(user_id).await),
            pending => inertia::lazy(async move || {
                TryItem::query()
                    .filter(TryItem::user_id.eq(user_id))
                    .filter(TryItem::tried_entry_id.is_null())
                    .order_by(TryItem::id)
                    .get()
                    .await
            }),
            canDiscardHistory => laravel::config().app.env.is_local(),
        },
    )
}

async fn history_page(user_id: u64) -> laravel::Result<CursorPaginator<HistoryEntry>> {
    let entries = TrainingEntry::query()
        .filter(TrainingEntry::user_id.eq(user_id))
        .order_by(TrainingEntry::trained_on.desc())
        .order_by(TrainingEntry::id.desc())
        .cursor_paginate(HISTORY_PAGE_SIZE)
        .await?;
    let ids: Vec<_> = entries.items().iter().map(|entry| entry.id).collect();
    let items = TryItem::query()
        .filter(TryItem::user_id.eq(user_id))
        .filter(TryItem::source_entry_id.is_in(ids.clone()) | TryItem::tried_entry_id.is_in(ids))
        .order_by(TryItem::id)
        .get()
        .await?;

    let mut added: HashMap<u64, Vec<String>> = HashMap::new();
    let mut tried: HashMap<u64, Vec<String>> = HashMap::new();
    for item in items {
        if let Some(entry_id) = item.tried_entry_id {
            tried.entry(entry_id).or_default().push(item.description.clone());
        }
        added.entry(item.source_entry_id).or_default().push(item.description);
    }

    Ok(entries.map(|entry| HistoryEntry {
        added_items: added.remove(&entry.id).unwrap_or_default(),
        tried_items: tried.remove(&entry.id).unwrap_or_default(),
        entry,
    }))
}

pub async fn create(user: Authenticated<User>) -> laravel::Result<Page> {
    entry_page(user.id, None).await
}

pub async fn store(user: Authenticated<User>, Valid(form): Valid<EntryInput>) -> laravel::Result<Redirect> {
    let user_id = user.id;
    db::transaction(async |_| {
        let entry = create!(TrainingEntry {
            user_id: user_id,
            trained_on: form.trained_on,
            note: &form.note,
        })
        .await?;
        save_checklist(user_id, entry.id, form).await
    })
    .await?;
    Ok(redirect!(index))
}

pub async fn edit(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Page> {
    let entry = owned_entry(user.id, id).await?;
    entry_page(user.id, Some(entry)).await
}

pub async fn update(
    user: Authenticated<User>,
    Params(id): Params<u64>,
    Valid(form): Valid<EntryInput>,
) -> laravel::Result<Redirect> {
    let user_id = user.id;
    db::transaction(async |_| {
        let updated = update!(TrainingEntry::query()
        .filter(TrainingEntry::user_id.eq(user_id))
        .filter(TrainingEntry::id.eq(id)) {
            trained_on: form.trained_on,
            note: &form.note,
        })
        .await?;
        if updated == 0 {
            return Err(laravel::abort(404));
        }
        save_checklist(user_id, id, form).await
    })
    .await?;
    Ok(redirect!(index))
}

async fn entry_page(user_id: u64, entry: Option<TrainingEntry>) -> laravel::Result<Page> {
    let mut items = TryItem::query().filter(TryItem::user_id.eq(user_id));
    if let Some(entry) = &entry {
        items = items.filter(
            TryItem::tried_entry_id.is_null()
                | TryItem::tried_entry_id.eq(entry.id)
                | TryItem::source_entry_id.eq(entry.id),
        );
    } else {
        items = items.filter(TryItem::tried_entry_id.is_null());
    }
    let items = items.order_by(TryItem::id).get().await?;
    Ok(inertia::render("Entry", props! { entry => entry, items => items }))
}

async fn save_checklist(user_id: u64, entry_id: u64, form: EntryInput) -> laravel::Result<()> {
    let mut tried_item_ids = form.tried_item_ids;
    tried_item_ids.sort_unstable();

    update!(TryItem::query()
    .filter(TryItem::user_id.eq(user_id))
    .filter(TryItem::tried_entry_id.eq(entry_id)) {
        tried_entry_id: None::<u64>,
    })
    .await?;

    for id in tried_item_ids {
        let updated = update!(TryItem::query()
        .filter(TryItem::user_id.eq(user_id))
        .filter(TryItem::id.eq(id))
        .filter(TryItem::source_entry_id.ne(entry_id))
        .filter(TryItem::tried_entry_id.is_null()) {
            tried_entry_id: entry_id,
        })
        .await?;
        if updated == 0 {
            invalid!(tried_item_ids => "A selected item is no longer available. Reload the session and try again.");
        }
    }

    for description in form.new_items {
        create!(TryItem {
            user_id: user_id,
            source_entry_id: entry_id,
            tried_entry_id: None::<u64>,
            description: description,
        })
        .await?;
    }
    Ok(())
}

pub async fn destroy(user: Authenticated<User>, Params(id): Params<u64>) -> laravel::Result<Redirect> {
    owned_entry(user.id, id).await?.delete().await?;
    Ok(redirect!(index))
}

async fn owned_entry(user_id: u64, id: u64) -> laravel::Result<TrainingEntry> {
    TrainingEntry::query()
        .filter(TrainingEntry::user_id.eq(user_id))
        .filter(TrainingEntry::id.eq(id))
        .first_or_fail()
        .await
}
