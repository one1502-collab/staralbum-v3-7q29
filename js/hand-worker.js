/* hand-worker.js —— 后台线程里的手部识别：不占用页面主线程，圣诞树的渲染不受影响。
 * 主线程每帧把摄像头画面做成 ImageBitmap 传进来（transfer，不拷贝像素），这里认出手势后只回传结果。
 * 用的是 Google 的 MediaPipe Tasks Vision（lib 文件夹，Apache-2.0 许可），全部在本机运行。 */
import { FilesetResolver, HandLandmarker } from '../lib/vision_bundle.mjs';
import './gesture-rules.js';

const gestureOf = self.CT.gestureOf;
let landmarker = null;

// 这个库自带“使用情况统计”：识别任务建好以后，每分钟往 Google 的一个日志地址发一次 POST（任务类型、运行模式、
// 操作系统、版本号，以及调用次数、耗时这类计数，不含画面），而且没有开关可以关。这不是这里需要的东西，直接拦掉：
// 识别只在本机进行，不往外发任何东西。库这边收到的是一个空的“发送成功”，不受影响
const rawFetch = self.fetch.bind(self);
self.fetch = function (input, init) {
  const url = typeof input === 'string' ? input : (input && input.url) || String(input);
  if (/\/\/odml\.pa\.googleapis\.com\/v1\/log/.test(url)) return Promise.resolve(new Response('', { status: 200 }));
  return rawFetch(input, init);
};

// 这个库加载完会打一句 “INFO: Created TensorFlow Lite XNNPACK delegate for CPU.”，而且是用 console.error 打的，
// 在控制台里看着像出了错。只是一句提示，这里把它滤掉，真正的错误信息照常输出
const rawError = self.console.error.bind(self.console);
self.console.error = function () {
  if (typeof arguments[0] === 'string' && arguments[0].startsWith('INFO:')) return;
  rawError.apply(null, arguments);
};

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      const base = new URL('../lib/', self.location.href).href;
      // 第二个参数 true：用给模块 Worker 准备的那套加载脚本
      const vision = await FilesetResolver.forVisionTasks(base + 'wasm', true);
      landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate: 'CPU' },
        runningMode: 'VIDEO',
        numHands: 1,
        // 置信度门槛比默认的 0.5 低一档：能多认出一些角度和姿势，实测不会把没有手的地方误认成手
        minHandDetectionConfidence: 0.3,
        minHandPresenceConfidence: 0.3,
        minTrackingConfidence: 0.3,
      });
      // 预热：先用一帧黑的跑一遍，把一次性开销在这里消化掉
      const cv = new OffscreenCanvas(64, 64);
      cv.getContext('2d').fillRect(0, 0, 64, 64);
      const warm = cv.transferToImageBitmap();
      landmarker.detectForVideo(warm, performance.now());
      warm.close();
      self.postMessage({ type: 'ready' });
    } else if (m.type === 'frame') {
      if (!landmarker) {
        m.bitmap.close();
        return;
      }
      const res = landmarker.detectForVideo(m.bitmap, m.ts); // ts 必须一帧比一帧大，由主线程用 performance.now() 给
      m.bitmap.close();
      const lm = res.landmarks && res.landmarks[0];
      let pts = null;
      if (lm) {
        pts = new Float32Array(42);
        for (let i = 0; i < 21; i++) {
          pts[i * 2] = lm[i].x;
          pts[i * 2 + 1] = lm[i].y;
        }
      }
      self.postMessage({ type: 'result', gesture: lm ? gestureOf(lm) : null, pts });
    }
  } catch (err) {
    self.postMessage({ type: 'error', error: String((err && err.message) || err).slice(0, 300) });
  }
};
