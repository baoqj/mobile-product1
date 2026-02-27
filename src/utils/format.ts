/**
 * 格式化计数数字显示
 * - 0~999：正常显示数字
 * - 1000~1999：显示为 1,### (如 1,234)
 * - 2000~999,999：显示为 ###.#k (如 2.5k)
 * - 1,000,000 以上：显示为 ###.#M (如 1.2M)
 */
export function formatCount(count: number | undefined | null): string {
  if (count === undefined || count === null) {
    return '0';
  }

  const num = Math.floor(count);

  if (num < 0) {
    return '0';
  }

  if (num < 1000) {
    // 0~999：正常显示
    return num.toString();
  }

  if (num < 2000) {
    // 1000~1999：显示为 1,###
    return num.toLocaleString('en-US');
  }

  if (num < 1000000) {
    // 2000~999,999：显示为 ###.#k
    const k = num / 1000;
    // 保留一位小数，如果是整数则不显示小数
    if (k === Math.floor(k)) {
      return `${Math.floor(k)}k`;
    }
    return `${k.toFixed(1)}k`;
  }

  // 1,000,000 以上：显示为 ###.#M
  const m = num / 1000000;
  // 保留一位小数，如果是整数则不显示小数
  if (m === Math.floor(m)) {
    return `${Math.floor(m)}M`;
  }
  return `${m.toFixed(1)}M`;
}

