/* gesture-rules.js —— 手势的判断规则和“手势 → 操作”的规则。只有纯计算，不碰页面：
 *   · gestureOf           后台线程（hand-worker.js）用它把手上的 21 个点判成是哪种手势
 *   · createGestureLogic  主程序（app.js）用它决定什么时候切换形态、什么时候翻一张
 * 这个文件既能当普通脚本加载，也能被 import，还能在 Node 里 require（开发时跑测试用）。 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.CT = root.CT || {};
  Object.assign(root.CT, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));

  const NAMES = { fist: '握拳', palm: '张开手掌', point: '伸食指', other: '其它手势', none: '没识别到手' };
  // 每种形态下，用哪种手势来翻照片
  const CONTROL = { tornado: 'palm', photo: 'point' };
  const TARGET = { fist: 'tree', palm: 'tornado', point: 'photo' };

  // 用 21 个关键点的相对位置判断手势：只比较长度，和手的大小、在画面里的位置都无关
  function gestureOf(lm) {
    const w = lm[0];
    const size = dist(w, lm[9]) || 1e-6; // 手腕到中指根部的距离，当作手的尺寸
    const F = [[5, 6, 8], [9, 10, 12], [13, 14, 16], [17, 18, 20]]; // 食指、中指、无名指、小指：根部、中间关节、指尖
    // 手指伸直：指尖比中间关节离手腕更远，并且指尖离根部足够远
    const up = F.map(([mcp, pip, tip]) => dist(lm[tip], w) > dist(lm[pip], w) * 1.12 && dist(lm[tip], lm[mcp]) > dist(lm[pip], lm[mcp]) * 1.05);
    const n = up.filter(Boolean).length;
    if (n >= 3) return 'palm'; // 四根都伸直是手掌；有一根没完全伸直也算，免得太挑姿势
    if (n === 0) {
      // 握紧的拳头：指尖折回到指根附近（指尖到指根的距离不到指节长度的 1.6 倍）。
      // 只是半弯着的手指不满足这一条，不算拳头，免得手随意放着就被当成要回圣诞树
      const folded = F.filter(([mcp, pip, tip]) => dist(lm[tip], lm[mcp]) < 1.6 * (dist(lm[pip], lm[mcp]) || 1e-6)).length;
      return folded >= 3 ? 'fist' : 'other';
    }
    if (n === 1 && up[0]) return 'point';
    return 'other';
  }

  /**
   * 手势 → 操作。
   * 每来一帧识别结果就 feed 一次（sample：{ seen, gesture, x }，x 是手在画面里的横向位置 0–1，t 是秒）：
   *   · 某个手势连续保持 hold 秒，且它对应的形态和现在不一样 → onMode(形态)
   *   · 当前形态对应的那个手势（照片展示是手掌，看大图是食指），放在画面左边缘 zone 这么宽的一条里 → 不停地
   *     onStep(+1)（照片往左滚，看下一张）；放在右边缘 → onStep(-1)（往右滚，看上一张）。
   *     刚放到边上时马上翻一张，之后每 auto 秒翻一张；手回到中间或者拿开就停
   * x 是镜像后的位置（和摄像头小窗里看到的一致），所以“画面左边”就是人在小窗里看到的左边。
   * 短暂丢帧（手晃了一下、没认出来）不算手势变化；刚切换形态后的 lock 秒内不翻，因为换姿势时手总会晃。
   */
  function createGestureLogic(hooks, opts) {
    hooks = hooks || {};
    opts = opts || {};
    const HOLD = opts.hold == null ? 0.3 : opts.hold;
    const LOCK = opts.lock == null ? 0.9 : opts.lock;
    const ZONE = opts.zone == null ? 0.28 : opts.zone; // 画面左右两端各留这么宽的一条，手放进去就不停地翻
    const HYST = opts.hysteresis == null ? 0.04 : opts.hysteresis; // 已经放进去了，要多退回一点才算出来，免得手在边界上抖一下就反复触发
    const AUTO = opts.auto == null ? 0.75 : opts.auto; // 放在边缘时，每隔多少秒翻一张
    const COOL = opts.cooldown == null ? 0.45 : opts.cooldown;
    const GAP = opts.gap == null ? 0.15 : opts.gap;
    const st = {
      mode: 'tree', // 'tree' | 'tornado' | 'photo'
      gesture: 'none', // 当前认定的手势（已经忽略了短暂丢帧）
      x: 0.5, // 手的横向位置
      held: 0, // 当前手势已经保持了多久
      zone: '', // 手放在哪一段：'L' 左边缘、'C' 中间、'R' 右边缘；'' = 现在的状态不翻照片（没认到手、手势不对、刚切换形态）
      nextAt: 0, // 放在边缘时，下一次翻照片的时刻
      cand: 'none',
      candSince: 0,
      lockUntil: 0,
      coolUntil: 0,
      lastSeen: -1e9,
      skip: null, // 页面按钮刚切换过形态时，正保持着的这个手势不再触发切换，直到它变了
      t: 0,
    };

    // 页面里的形态变了（按钮、键盘、手势本身都会走到这里）。manual = 不是手势触发的
    function setMode(mode, manual) {
      st.mode = mode;
      st.zone = '';
      st.lockUntil = st.t + (manual ? 0.3 : LOCK);
      st.skip = manual ? st.gesture : null;
    }

    function feed(sample, t) {
      st.t = t;
      if (sample.seen) {
        st.x = sample.x;
        st.lastSeen = t;
      }
      const now = sample.seen ? sample.gesture || 'other' : t - st.lastSeen > GAP ? 'none' : st.gesture;
      if (now !== st.cand) {
        st.cand = now;
        st.candSince = t;
        if (st.skip && now !== st.skip) st.skip = null;
      }
      st.gesture = now;
      st.held = t - st.candSince;

      const target = TARGET[now];
      if (target && target !== st.mode && st.held >= HOLD && now !== st.skip) {
        st.mode = target;
        st.lockUntil = t + LOCK;
        st.zone = '';
        st.skip = null;
        if (hooks.onMode) hooks.onMode(target);
      }

      const ctl = CONTROL[st.mode];
      if (!sample.seen || now !== ctl || t < st.lockUntil) {
        st.zone = '';
        return;
      }
      // 带一点回滞：已经放在边缘里了，那一侧的边界就放宽一点，手要在边界上抖动才不会一会儿进一会儿出
      const inL = sample.x < (st.zone === 'L' ? ZONE + HYST : ZONE);
      const inR = sample.x > 1 - (st.zone === 'R' ? ZONE + HYST : ZONE);
      const zone = inL ? 'L' : inR ? 'R' : 'C';
      if (zone !== st.zone) {
        st.zone = zone;
        st.nextAt = t; // 刚放到边上：不用等，马上翻一张
      }
      if (zone === 'C' || t < st.nextAt || t < st.coolUntil) return;
      st.nextAt = t + AUTO;
      st.coolUntil = t + COOL;
      if (hooks.onStep) hooks.onStep(zone === 'L' ? 1 : -1);
    }

    return { state: st, feed, setMode, zone: ZONE, auto: AUTO };
  }

  return { gestureOf, createGestureLogic, GESTURE_NAMES: NAMES, GESTURE_CONTROL: CONTROL };
});
