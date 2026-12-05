use laravel::model::{BelongsTo, Faker, IntoCreate, create, factory, model};
use laravel::time::{Timestamp, civil::Date};

use super::User;

#[model]
pub struct TrainingEntry {
    pub id: u64,
    #[serde(skip)]
    pub user_id: u64,
    pub trained_on: Date,
    pub note: String,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
    #[belongs_to]
    pub user: BelongsTo<User>,
}

impl TrainingEntry {
    pub async fn discard_all(user_id: u64) -> laravel::Result<()> {
        Self::query().filter(Self::user_id.eq(user_id)).delete().await?;
        Ok(())
    }
}

#[factory(TrainingEntry)]
pub struct TrainingEntryFactory;

impl TrainingEntryFactory {
    fn definition(fake: &mut Faker) -> impl IntoCreate<TrainingEntry> {
        create!(TrainingEntry {
            user: User::factory(),
            trained_on: laravel::time::today(),
            note: fake.sentence(),
        })
    }
}
