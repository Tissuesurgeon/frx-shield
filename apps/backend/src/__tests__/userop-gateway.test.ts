import { describe, it, expect } from 'vitest';
import { SubmitUserOpSchema, UserOpActionSchema } from '@frx-shield/shared';

describe('UserOp gateway schemas', () => {
  it('accepts valid submit payload', () => {
    const parsed = SubmitUserOpSchema.parse({
      userOpHash: '0x' + 'ab'.repeat(32),
      smartAccountAddress: '0x1234567890123456789012345678901234567890',
      ownerEoaAddress: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
      targetContract: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
      callData: '0x095ea7b3' + '0'.repeat(128),
      userOp: { sender: '0x1234567890123456789012345678901234567890', signature: '0x' },
      tokenName: 'USDC',
    });
    expect(parsed.tokenName).toBe('USDC');
  });

  it('accepts approve and kill actions by userOpHash', () => {
    const hash = '0x' + 'cd'.repeat(32);
    expect(
      UserOpActionSchema.parse({
        userOpHash: hash,
        walletAddress: '0x1234567890123456789012345678901234567890',
      }).userOpHash,
    ).toBe(hash);
  });

  it('rejects missing userOpHash on submit', () => {
    expect(() =>
      SubmitUserOpSchema.parse({
        smartAccountAddress: '0x1234567890123456789012345678901234567890',
        ownerEoaAddress: '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd',
        targetContract: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238',
        callData: '0x',
        userOp: {},
      }),
    ).toThrow();
  });
});
