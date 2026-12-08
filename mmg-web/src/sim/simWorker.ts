import { advanceDays } from './engine';
import type { GameState } from './types';

interface WorkerRequest {
  id: number;
  state: GameState;
  days: number;
}

interface WorkerResponse {
  id: number;
  state: GameState;
}

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const { id, state, days } = e.data;
  const nextState = advanceDays(state, days);
  const res: WorkerResponse = { id, state: nextState };
  self.postMessage(res);
};
