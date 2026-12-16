export const GENRES = [
  "Roman",
  "Tarixiy roman",
  "Qissa",
  "Hikoya",
  "She'riyat",
  "Antiutopiya",
  "Satira",
  "Fantastika",
  "Detektiv",
  "Ilmiy-ommabop",
  "Darslik",
  "Bolalar adabiyoti",
] as const;

export const BOOK_STATUSES = ["available", "borrowed"] as const;
export type BookStatus = (typeof BOOK_STATUSES)[number];

export const STATUS_LABELS: Record<BookStatus, string> = {
  available: "Mavjud",
  borrowed: "Berilgan",
};

export const MIN_PUBLICATION_YEAR = 1000;
