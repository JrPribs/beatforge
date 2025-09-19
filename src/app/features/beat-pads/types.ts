export interface PadConfiguration {
  id: string;
  sample?: AudioSample;
  color: string;
  label: string;
  volume: number;
  pitch: number;
  enabled: boolean;
}

export interface AudioSample {
  id: string;
  name: string;
  url: string;
  displayName: string;
  category: {
    name: string;
    color: string;
  };
}

export interface TriggerEvent {
  padId: string;
  velocity: number;
  timestamp: number;
  inputType: 'touch' | 'mouse' | 'keyboard';
}

export type PadState = 'idle' | 'pressed' | 'recording';

export interface KeyboardMapping {
  key: string;
  code: string;
  padIndex: number;
}