export type Trash = {
  plastic: number;
  glass: number;
  paper: number;
  bio: number;
};

export type Resources = {
  water: number;
  feed: number;
  /** Craft supply — shop / future recipes. */
  glue: number;
  /** Garden compost output — speeds crop growth. */
  fertilizer: number;
  trash: Trash;
};