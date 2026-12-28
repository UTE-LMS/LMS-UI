// Khởi động LMS-API thật (tệp JAR) cho bộ E2E thật. Playwright gọi tệp này qua webServer và tự dừng khi chạy xong.
// Dữ liệu do profile "demo" của API tạo, tiền tố riêng cho mỗi lần chạy (E2E_RUN_KEY) nên chạy lại nhiều lần không trùng.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const env = process.env;

function fail(message) {
  console.error(`[e2e:real] ${message}`);
  process.exit(1);
}

function findJar() {
  const target = resolve(import.meta.dirname, '../../../LMS-API/target');
  const name = existsSync(target) && readdirSync(target).find(file => /^LMS-API-.*\.jar$/.test(file));
  return name ? join(target, name) : undefined;
}

function canConnect(host, port) {
  return new Promise(done => {
    const socket = connect({ host, port, timeout: 5000 });
    socket.once('connect', () => { socket.destroy(); done(true); });
    socket.once('timeout', () => { socket.destroy(); done(false); });
    socket.once('error', () => done(false));
  });
}

// Bắt buộc khai báo riêng (không dùng lại MONGODB_URI) để không vô tình ghi dữ liệu thử vào CSDL đang dùng.
const mongoUri = env.E2E_MONGODB_URI;
if (!mongoUri) {
  fail('Chưa đặt E2E_MONGODB_URI (MongoDB replica set dành riêng cho kiểm thử). Xem doc/testing-and-quality.md, mục E2E.');
}
const [, host, port = '27017'] = /^mongodb:\/\/(?:[^@/]*@)?([^:/,]+)(?::(\d+))?/.exec(mongoUri)
  ?? fail('E2E_MONGODB_URI phải có dạng mongodb://máy:cổng/tên-csdl?replicaSet=...');
if (!await canConnect(host, Number(port))) {
  fail(`Không kết nối được MongoDB tại ${host}:${port}. Hãy khởi động MongoDB rồi chạy lại.`);
}

const jar = env.E2E_API_JAR ?? findJar();
if (!jar || !existsSync(jar)) {
  fail('Không thấy tệp JAR của LMS-API. Trong thư mục LMS-API chạy: ./mvnw -DskipTests package (hoặc đặt E2E_API_JAR).');
}

const workDir = join(tmpdir(), `lms-e2e-real-${env.E2E_API_PORT}`);
rmSync(workDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });
const logPath = join(workDir, 'api.log');
const log = openSync(logPath, 'w');

const java = env.JAVA_HOME ? join(env.JAVA_HOME, 'bin', 'java') : 'java';
const api = spawn(java, ['-Xmx512m', '-jar', jar], {
  cwd: workDir,
  stdio: ['ignore', log, log],
  env: {
    ...env,
    // Biến môi trường được ưu tiên hơn application.properties đóng trong JAR.
    SPRING_MONGODB_URI: mongoUri,
    SPRING_PROFILES_ACTIVE: 'demo',
    SERVER_PORT: env.E2E_API_PORT,
    JWT_SECRET: randomBytes(48).toString('hex'),
    APP_CORS_ALLOWED_ORIGINS: env.E2E_UI_URL,
    APP_DEMO_KEY: env.E2E_RUN_KEY,
    DEMO_USER_PASSWORD: env.E2E_RUN_PASSWORD,
    SCORE_IMPORT_STORAGE_DIR: join(workDir, 'score-import'),
    // readiness chỉ "UP" sau khi seeder chạy xong, còn /actuator/health có thể "UP" sớm hơn.
    MANAGEMENT_ENDPOINT_HEALTH_PROBES_ENABLED: 'true',
  },
});
api.once('error', error => fail(`Không chạy được Java (${java}): ${error.message}`));
api.once('exit', code => {
  const tail = readFileSync(logPath, 'utf8').split('\n').slice(-25).join('\n');
  fail(`LMS-API đã dừng (mã thoát ${code}). Cuối log ${logPath}:\n${tail}`);
});
