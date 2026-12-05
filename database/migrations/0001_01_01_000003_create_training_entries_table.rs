use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("training_entries", |table| {
            table.id();
            table.foreign_id("user_id").constrained().cascade_on_delete();
            table.date("trained_on");
            table.text("note");
            table.text("next_focus").nullable();
            table.timestamps();
            table.index(["user_id", "trained_on", "id"]);
        })
        .await
}
