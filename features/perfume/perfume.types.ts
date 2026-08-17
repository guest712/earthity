/** Essential oils extracted at the perfume table. */
export type EssentialOilId = 'rose';

export type EssentialOilsSave = Partial<Record<EssentialOilId, number>>;

export type PerfumeExtractionJobSave = {
  id: string;
  /** Placed perfume_table item id in the mini-room. */
  tableId: string;
  oilId: EssentialOilId;
  startedAt: number;
  completesAt: number;
};

export type HomePerfumeSave = {
  extractionJobs: PerfumeExtractionJobSave[];
};
