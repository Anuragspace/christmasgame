import { GenderChoice } from '../world/worldData';

export type GameMode = 'title' | 'home' | 'exterior' | 'interior';
export type VehicleMode = 'foot' | 'bike' | 'car';

export interface GameState {
  mode: GameMode;
  gender: GenderChoice;
  playerName: string;
  readMorningNote: boolean;
  giftOpened: boolean;
  hasCarKey: boolean;
  vehicleMode: VehicleMode;
  activeCarId: string | null;
  house24OwnerHome: boolean;
  bikeUnlocked: boolean;
  transitioning: boolean;
  muted: boolean;
  currentSeed: number;
}

export function createInitialState(): GameState {
  return {
    mode: 'title',
    gender: 'girl',
    playerName: '',
    readMorningNote: false,
    giftOpened: false,
    hasCarKey: false,
    vehicleMode: 'foot',
    activeCarId: null,
    house24OwnerHome: false,
    bikeUnlocked: false,
    transitioning: false,
    muted: false,
    currentSeed: 0,
  };
}

export function resetRunState(state: GameState) {
  state.mode = 'home';
  state.readMorningNote = false;
  state.giftOpened = false;
  state.hasCarKey = false;
  state.vehicleMode = 'foot';
  state.activeCarId = null;
  state.house24OwnerHome = false;
  state.bikeUnlocked = false;
  state.transitioning = false;
}
