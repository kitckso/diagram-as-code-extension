import { encode } from 'plantuml-encoder';

export function encodePlantUml(text: string): string {
  return encode(text);
}
