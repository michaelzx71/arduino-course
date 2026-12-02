import { unzipSync } from 'fflate';

const MAX_FILE = 12 * 1024 * 1024;
const MAX_PROJECT = 1024 * 1024;
const LAUNCH = 'arduino_uno.arduino_when_board_launch';

type Value = Record<string, unknown>;
const record = (value: unknown): Value =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Value : {};
const items = (value: unknown): unknown[] => Array.isArray(value) ? value : [];

function literal(block: Value, name: string) {
  const input = items(record(block.inputs)[name]);
  const literal = items(input[1]);
  if (literal[0] !== 4 || (typeof literal[1] !== 'number' && typeof literal[1] !== 'string') || String(literal[1]).trim() === '') {
    throw new Error(`积木参数 ${name} 使用了暂不支持的表达式。`);
  }
  return Number(literal[1]);
}

function unzipProject(bytes: Uint8Array) {
  const files = unzipSync(bytes, { filter: file => file.name === 'project.json' && file.originalSize <= MAX_PROJECT });
  if (!Object.hasOwn(files, 'project.json')) throw new Error('找不到 project.json，或项目文件超过 1 MB。');
  return record(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(files['project.json'])));
}

function convertUno(project: Value) {
  const boards = items(project.targets).map(record).filter(target => target.deviceId === 'arduino_uno');
  if (boards.length !== 1) throw new Error('请选择包含一块 Arduino UNO 的汇编程项目。');
  const board = boards[0];
  const source = record(board.codes).arduinoc;
  if (board.editorMode !== 'block' && typeof source === 'string' && source.trim()) return source;

  const blocks = record(board.blocks);
  const starts = Object.values(blocks).map(record).filter(block => block.topLevel && block.opcode === LAUNCH);
  if (starts.length !== 1) throw new Error('导入需要一个“Arduino UNO 启动时”积木。');
  const visited = new Set<string>();
  const pins = new Set<number>();
  const statements = (start: unknown, allowForever: boolean) => {
    let id = start;
    const lines: string[] = [];
    let loop: string[] = [];
    while (id != null) {
      if (typeof id !== 'string' || !Object.hasOwn(blocks, id) || visited.has(id) || visited.size >= 2000) {
        throw new Error('项目的积木连接无效或超过导入限制。');
      }
      visited.add(id);
      const block = record(blocks[id]);
      if (block.opcode === 'control_forever' && allowForever && block.next == null) {
        loop = statements(items(record(block.inputs).SUBSTACK)[1], false).lines;
      } else if (block.opcode === 'arduino_uno.setDigital') {
        const pin = literal(block, 'PORT');
        const level = items(record(block.fields).LEVEL)[0];
        if (!Number.isInteger(pin) || pin < 0 || pin > 13 || !['0', '1'].includes(String(level))) {
          throw new Error('数字输出积木的引脚或电平设置无效。');
        }
        pins.add(pin);
        lines.push(`digitalWrite(${pin}, ${String(level) === '1' ? 'HIGH' : 'LOW'});`);
      } else if (block.opcode === 'control_wait') {
        const seconds = literal(block, 'DURATION');
        if (!Number.isFinite(seconds) || seconds < 0 || seconds > 4294967) throw new Error('等待时间超出范围。');
        lines.push(`delay(${Math.round(seconds * 1000)});`);
      } else {
        throw new Error(`暂不支持此积木（${String(block.opcode ?? '未知')}）。`);
      }
      id = block.next;
    }
    return { lines, loop };
  };

  const { lines, loop } = statements(starts[0].next, true);
  if (!lines.length && !loop.length) throw new Error('UNO 启动积木下没有可运行的程序。');
  const setup = [...Array.from(pins, pin => `pinMode(${pin}, OUTPUT);`), ...lines];
  const fn = (name: string, body: string[]) => [`void ${name}() {`, ...body.map(line => `  ${line}`), '}'].join('\n');
  return `${fn('setup', setup)}\n\n${fn('loop', loop)}\n`;
}

export async function importSketch(file: File): Promise<string> {
  if (file.size > MAX_FILE) throw new Error('请选择 12 MB 以内的文件。');
  const ext = file.name.split('.').at(-1)?.toLowerCase();
  if (ext === 'mblock') {
    try {
      return convertUno(unzipProject(new Uint8Array(await file.arrayBuffer())));
    } catch (error) {
      const message = error instanceof Error && /[\u3400-\u9fff]/.test(error.message) ? error.message : '无法读取此汇编程项目。';
      throw new Error(`${message} 请在汇编程中将 Arduino 源码保存为 .ino 或 .cpp 后上传。`);
    }
  }
  if (ext !== 'ino' && ext !== 'cpp') throw new Error('请选择 .mblock、.ino 或 .cpp 文件。');
  const source = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
  if (!source.trim() || source.includes('\0')) throw new Error('文件没有可读的 Arduino 源码。');
  return source;
}
