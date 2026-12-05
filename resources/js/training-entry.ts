export interface TrainingEntry {
    id: number;
    trained_on: string;
    note: string;
}

export interface TryItem {
    id: number;
    source_entry_id: number;
    tried_entry_id: number | null;
    description: string;
}

export function today() {
    const date = new Date();
    return new Intl.DateTimeFormat('sv-SE').format(date);
}
