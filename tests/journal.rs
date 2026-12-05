use app::models::{TrainingEntry, TryItem, User};
use laravel::testing::prelude::*;

#[laravel::test]
async fn users_can_register_sign_out_and_sign_back_in(app: Application) {
    app.get("/journal").await.assert_redirect_to("/login");

    app.post("/register")
        .form([
            ("name", "Sam"),
            ("email", "Sam@example.com"),
            ("password", "rolling-today"),
            ("password_confirmation", "rolling-today"),
        ])
        .await
        .assert_redirect_to("/journal")
        .assert_authenticated();

    let user = User::query().first_or_fail().await.unwrap();
    app.post("/logout").acting_as(&user).await.assert_guest();
    app.post("/login")
        .form([("email", "Sam@example.com"), ("password", "rolling-today")])
        .await
        .assert_redirect_to("/journal")
        .assert_authenticated_as(&user);
}

#[laravel::test]
async fn journal_orders_sessions_and_only_the_owner_can_change_them(app: Application) {
    let owner = User::factory().create().await.unwrap();
    let other = User::factory().create().await.unwrap();

    app.post("/journal")
        .acting_as(&owner)
        .form([("trained_on", "2026-12-05"), ("note", "Worked on guard retention")])
        .await
        .assert_redirect_to("/journal");

    app.post("/journal")
        .acting_as(&owner)
        .form([("trained_on", "2026-12-03"), ("note", "Backdated session")])
        .await
        .assert_redirect_to("/journal");

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Journal")
        .equals("entries.data.0.trained_on", "2026-12-05")
        .equals("entries.data.1.note", "Backdated session");

    app.get("/journal")
        .acting_as(&other)
        .await
        .assert_inertia()
        .equals("entries.data", json!([]));
    app.get("/journal/1/edit").acting_as(&other).await.assert_status(404);
    app.put("/journal/1")
        .acting_as(&other)
        .form([("trained_on", "2026-12-05"), ("note", "Changed")])
        .await
        .assert_status(404);
    app.delete("/journal/1").acting_as(&other).await.assert_status(404);

    app.get("/journal/1/edit")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .component("Entry")
        .equals("entry.note", "Worked on guard retention");

    app.put("/journal/1")
        .acting_as(&owner)
        .form([("trained_on", "2026-12-05"), ("note", "Edited session")])
        .await
        .assert_redirect_to("/journal");

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("entries.data.0.note", "Edited session");

    app.delete("/journal/1")
        .acting_as(&owner)
        .await
        .assert_redirect_to("/journal");
    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("entries.data.0.note", "Backdated session")
        .missing("entries.data.1");
}

#[laravel::test]
async fn logging_a_session_requires_a_real_date_and_a_note(app: Application) {
    let owner = User::factory().create().await.unwrap();

    app.post("/journal")
        .acting_as(&owner)
        .from("/journal/new")
        .form([("trained_on", "2026-02-30"), ("note", "   ")])
        .await
        .assert_redirect_back_with_errors(&["trained_on", "note"]);

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("entries.data", json!([]));
}

#[laravel::test]
async fn checklist_carries_forward_and_records_what_was_tried(app: Application) {
    let owner = User::factory().create().await.unwrap();
    let other = User::factory().create().await.unwrap();

    app.post("/journal")
        .acting_as(&owner)
        .json(json!({
            "trained_on": "2026-12-03",
            "note": "Worked on guard retention",
            "new_items": ["Find the underhook", "Frame before they settle"]
        }))
        .await
        .assert_redirect_to("/journal");

    app.get("/journal/new")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("items.0.description", "Find the underhook")
        .equals("items.1.description", "Frame before they settle");

    app.get("/journal/new")
        .acting_as(&other)
        .await
        .assert_inertia()
        .equals("items", json!([]));

    app.post("/journal")
        .acting_as(&other)
        .from("/journal/new")
        .form([
            ("trained_on", "2026-12-04"),
            ("note", "Another account"),
            ("tried_item_ids[0]", "1"),
        ])
        .await
        .assert_redirect_back_with_errors(&["tried_item_ids"]);

    app.get("/journal")
        .acting_as(&other)
        .await
        .assert_inertia()
        .equals("entries.data", json!([]));

    app.post("/journal")
        .acting_as(&owner)
        .json(json!({
            "trained_on": "2026-12-05",
            "note": "Found the underhook twice",
            "tried_item_ids": [1],
            "new_items": ["Come up to the dogfight"]
        }))
        .await
        .assert_redirect_to("/journal");

    app.get("/journal/new")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("items.0.description", "Frame before they settle")
        .equals("items.1.description", "Come up to the dogfight")
        .missing("items.2");

    let response = app.get("/journal").acting_as(&owner).await;
    response
        .assert_inertia()
        .equals("entries.data.0.tried_items", json!(["Find the underhook"]));
    let entry = app::models::TrainingEntry::query()
        .filter(app::models::TrainingEntry::note.eq("Found the underhook twice"))
        .first_or_fail()
        .await
        .unwrap();
    let edit_url = format!("/journal/{}/edit", entry.id);
    app.get(&edit_url)
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("items.0.tried_entry_id", entry.id);

    app.put(format!("/journal/{}", entry.id))
        .acting_as(&owner)
        .json(json!({
            "trained_on": "2026-12-05",
            "note": "Correction",
            "tried_item_ids": [2]
        }))
        .await
        .assert_redirect_to("/journal");

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("pending.0.description", "Find the underhook")
        .equals("entries.data.0.tried_items", json!(["Frame before they settle"]));

    app.delete(format!("/journal/{}", entry.id))
        .acting_as(&owner)
        .await
        .assert_redirect_to("/journal");

    app.get("/journal/new")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("items.1.description", "Frame before they settle")
        .missing("items.2");
}

#[laravel::test]
async fn discard_removes_the_current_accounts_entries_and_items(app: Application) {
    let owner = User::factory().create().await.unwrap();
    let other = User::factory().create().await.unwrap();

    for (user, items) in [
        (&owner, vec!["Underhook", "Frame"]),
        (&other, vec!["Other account item"]),
    ] {
        app.post("/journal")
            .acting_as(user)
            .json(json!({
                "trained_on": "2026-12-03",
                "note": "Training",
                "new_items": items
            }))
            .await
            .assert_redirect_to("/journal");
    }

    app.post("/journal")
        .acting_as(&owner)
        .json(json!({
            "trained_on": "2026-12-05",
            "note": "Tried the underhook",
            "tried_item_ids": [1]
        }))
        .await
        .assert_redirect_to("/journal");

    app::models::TrainingEntry::discard_all(owner.id).await.unwrap();

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("entries.data", json!([]))
        .equals("pending", json!([]));

    app.get("/journal/new")
        .acting_as(&other)
        .await
        .assert_inertia()
        .equals("items.0.description", "Other account item");
}

#[laravel::test]
async fn discard_is_unavailable_outside_local(app: Application) {
    let owner = User::factory().create().await.unwrap();

    app.get("/journal")
        .acting_as(&owner)
        .await
        .assert_inertia()
        .equals("canDiscardHistory", false);

    app.delete("/journal/history")
        .acting_as(&owner)
        .await
        .assert_status(404);
}

#[laravel::test]
async fn journal_loads_older_sessions_separately_from_the_pending_checklist(app: Application) {
    let oldest = TrainingEntry::factory().create().await.unwrap();
    let owner = User::query()
        .filter(User::id.eq(oldest.user_id))
        .first_or_fail()
        .await
        .unwrap();
    let pending = TryItem::factory(&oldest)
        .description("Try a knee cut")
        .create()
        .await
        .unwrap();
    let newer = TrainingEntry::factory()
        .count(20)
        .for_(TrainingEntry::user, &owner)
        .create()
        .await
        .unwrap();
    let other = TrainingEntry::factory().create().await.unwrap();
    TryItem::factory(&other).create().await.unwrap();

    let response = app.get("/journal").acting_as(&owner).await;
    response
        .assert_inertia()
        .equals("entries.data.0.id", newer.last().unwrap().id)
        .equals("entries.data.19.id", newer.first().unwrap().id)
        .missing("entries.data.20")
        .equals("pending.0.id", pending.id)
        .missing("pending.1");

    let first_page = response.assert_inertia();
    let next_url = first_page
        .prop("entries.next_page_url")
        .and_then(serde_json::Value::as_str)
        .unwrap();

    app.get(next_url)
        .acting_as(&owner)
        .header("X-Inertia", "true")
        .header("X-Inertia-Version", &first_page.page().version)
        .header("X-Inertia-Partial-Component", "Journal")
        .header("X-Inertia-Partial-Data", "entries")
        .await
        .assert_inertia()
        .equals("entries.data.0.id", oldest.id)
        .equals("entries.data.0.added_items", json!(["Try a knee cut"]))
        .missing("entries.data.1")
        .equals("entries.next_page_url", json!(null))
        .missing("pending");
}
