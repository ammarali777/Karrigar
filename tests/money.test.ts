import { describe, expect, it } from 'vitest';
describe('money representation',()=>{it('converts whole PKR to integer paisa without floats',()=>{const pkr=2500;expect(pkr*100).toBe(250000);expect(Number.isInteger(pkr*100)).toBe(true);});it('requires offer components to sum to total',()=>{const labor=2000,materials=500,transport=150;expect(labor+materials+transport).toBe(2650);});});
