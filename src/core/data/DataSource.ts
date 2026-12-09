export type DataTopic =
  | 'flights'
  | 'aircraft'
  | 'zones'
  | 'queues'
  | 'bags'
  | 'resources'
  | 'alerts'
  | 'weather';

export type Unsubscribe = () => void;

/**
 * Abstraction over the simulation (v1) or a future live API/WebSocket.
 * UI modules subscribe by topic; they never talk to each other.
 */
export interface DataSource {
  start(): void;
  stop(): void;
  setSpeed(x: number): void;
  seek(time: Date): void;
  setPlaying(playing: boolean): void;
  subscribe(topic: DataTopic, cb: (payload: unknown) => void): Unsubscribe;
}
