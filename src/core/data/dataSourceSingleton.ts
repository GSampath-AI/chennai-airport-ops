import { SimDataSource } from './SimDataSource';

/** Shared sim data source instance (Stage 3 will drive this from a worker). */
export const dataSource = new SimDataSource();

export function getDataSource(): SimDataSource {
  return dataSource;
}
