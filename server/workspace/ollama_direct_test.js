/**
 * Ollama 直连测试脚本（无第三方依赖，需 Node.js 18+）
 * 运行方式：node ollama_direct_test.js
 * 可通过环境变量覆盖地址与模型：
 *   OLLAMA_HOST=http://127.0.0.1:11434 OLLAMA_MODEL=qwen2.5:7b node ollama_direct_test.js
 */

const HOST = (process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/$/, '');
const MODEL = process.env.OLLAMA_MODEL || '';
const TIMEOUT_MS = 10000;

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(HOST + path, { ...options, signal: controller.signal });
    const text = await res.text();
    let body;
    try { body = JSON.parse(text); } catch { body = text; }
    return { ok: res.ok, status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}

(async () => {
  console.log(`[1/3] 探测服务是否存活: GET ${HOST}/`);
  try {
    const root = await request('/');
    console.log(`  ✔ 连接成功 (HTTP ${root.status})，响应: ${JSON.stringify(root.body)}`);
  } catch (err) {
    console.error(`  ✘ 直连失败: ${err.name === 'AbortError' ? '请求超时(10s)' : err.message}`);
    console.error('  排查建议:');
    console.error('   - 确认 Ollama 已启动: ollama serve');
    console.error('   - 确认端口 11434 未被占用/防火墙未拦截');
    console.error('   - 若 Ollama 在远程/容器内，检查 OLLAMA_HOST 是否设为 0.0.0.0');
    process.exit(1);
  }

  console.log(`\n[2/3] 获取本地模型列表: GET ${HOST}/api/tags`);
  let models = [];
  try {
    const tags = await request('/api/tags');
    models = (tags.body.models || []).map(m => m.name);
    if (models.length === 0) {
      console.warn('  ⚠ 服务在线，但没有任何模型。先拉取一个: ollama pull qwen2.5:7b');
    } else {
      console.log('  ✔ 可用模型:', models.join(', '));
    }
  } catch (err) {
    console.error('  ✘ 获取模型列表失败:', err.message);
  }

  const model = MODEL || models[0];
  if (!model) {
    console.log('\n[3/3] 跳过生成测试（无可用模型）');
    return;
  }

  console.log(`\n[3/3] 生成测试: POST ${HOST}/api/generate (model=${model})`);
  try {
    const gen = await request('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, prompt: '只回复两个字：你好', stream: false }),
    });
    if (gen.ok) {
      console.log('  ✔ 模型响应:', (gen.body.response || '').trim());
      console.log('\n✅ Ollama 直连测试全部通过');
    } else {
      console.error(`  ✘ HTTP ${gen.status}:`, JSON.stringify(gen.body));
    }
  } catch (err) {
    console.error('  ✘ 生成请求失败:', err.name === 'AbortError' ? '超时(模型可能较大，可调大 TIMEOUT_MS)' : err.message);
  }
})();
