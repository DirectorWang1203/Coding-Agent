/**
 * 根据传入的时间计算相差毫秒数
 * @param time 需要比对的时间
 * @returns {number} 相差的毫秒数
 */

const diffMs = (time) => {
    const targetTime = new Date(time.replace(' ', 'T') + 'Z').getTime();
    const nowTime = Date.now();
    return Math.abs(nowTime - targetTime);
}

export default diffMs;