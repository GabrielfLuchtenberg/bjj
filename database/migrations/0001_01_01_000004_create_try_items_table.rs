use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("try_items", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.foreign_id("source_entry_id").references("training_entries").cascade_on_delete();
            table.foreign_id("tried_entry_id").nullable().references("training_entries").null_on_delete();
            table.text("description");
            table.timestamps();
            table.index(["user_id", "tried_entry_id"]);
            table.index(["source_entry_id"]);
            table.index(["tried_entry_id"]);
        })
        .await?;

    tx.query(
        "INSERT INTO try_items (user_id, source_entry_id, description, created_at, updated_at)
         SELECT user_id, id, next_focus, created_at, updated_at FROM training_entries
         WHERE next_focus IS NOT NULL AND TRIM(next_focus) <> ''",
    )
    .statement()
    .await?;

    tx.schema()
        .alter("training_entries", |table| {
            table.drop_column("next_focus");
        })
        .await
}
