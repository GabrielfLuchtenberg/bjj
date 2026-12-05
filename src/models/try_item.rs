use laravel::model::{create, model};
use laravel::time::Timestamp;

use super::TrainingEntry;

#[model]
pub struct TryItem {
    pub id: u64,
    #[serde(skip)]
    pub user_id: u64,
    pub source_entry_id: u64,
    pub tried_entry_id: Option<u64>,
    pub description: String,
    #[serde(skip)]
    pub created_at: Timestamp,
    #[serde(skip)]
    pub updated_at: Timestamp,
}

impl TryItem {
    pub fn factory(source: &TrainingEntry) -> TryItemFactory {
        TryItemFactory {
            user_id: source.user_id,
            source_entry_id: source.id,
            description: "Practice recovering guard".to_owned(),
        }
    }
}

pub struct TryItemFactory {
    user_id: u64,
    source_entry_id: u64,
    description: String,
}

impl TryItemFactory {
    pub fn description(mut self, description: impl Into<String>) -> Self {
        self.description = description.into();
        self
    }

    pub async fn create(self) -> laravel::Result<TryItem> {
        create!(TryItem {
            user_id: self.user_id,
            source_entry_id: self.source_entry_id,
            tried_entry_id: None::<u64>,
            description: self.description,
        })
        .await
    }
}
