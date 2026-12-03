import type { ValueTransformer } from 'typeorm';

// Драйвер pg повертає decimal як рядок ("45000.00"), тому перетворюємо його
// на число, щоб тип поля в коді (number) відповідав реальному значенню
export const decimalTransformer: ValueTransformer = {
  to: (value: number | null): number | null => value,
  from: (value: string | null): number | null =>
    value === null ? null : Number.parseFloat(value),
};
