import { useState } from 'react';
import './block-editor.css';

const labels = { mode: '设置引脚模式', digital: '设置数字口', pwm: '设置 PWM 输出', wait: '等待', check: '如果数字口为高电平' };
type Kind = keyof typeof labels;
type Block = { id: number; kind: Kind; pin: number; value: string; yes: Block[]; no: Block[] };
type Section = 'setup' | 'loop';
type Target = { section: Section; parent?: number; branch?: 'yes' | 'no'; before?: number };
type Drag = Kind | number;
let nextId = 1;
const make = (kind: Kind, pin = 13, value = kind === 'wait' ? '1000' : kind === 'pwm' ? '128' : kind === 'mode' ? 'OUTPUT' : 'HIGH'): Block =>
  ({ id: nextId++, kind, pin, value, yes: [], no: [] });
const initial = () => ({ setup: [make('mode')], loop: [make('digital'), make('wait'), make('digital', 13, 'LOW'), make('wait')] });
const pins = Array.from({ length: 14 }, (_, i) => i);
const pwm = [3, 5, 6, 9, 10, 11];

function cpp(blocks: Block[], depth: number): string {
  const pad = '  '.repeat(depth);
  return blocks.map(({ kind, pin, value, yes, no }) => {
    if (kind === 'check') return `${pad}if (digitalRead(${pin}) == HIGH) {\n${cpp(yes, depth + 1)}${pad}} else {\n${cpp(no, depth + 1)}${pad}}\n`;
    const statement = kind === 'mode' ? `pinMode(${pin}, ${value})`
      : kind === 'digital' ? `digitalWrite(${pin}, ${value})`
      : kind === 'pwm' ? `analogWrite(${pin}, ${value})` : `delay(${value})`;
    return `${pad}${statement};\n`;
  }).join('');
}

function find(blocks: Block[], id: number): Block | undefined {
  for (const b of blocks) {
    if (b.id === id) return b;
    const child = find(b.yes, id) ?? find(b.no, id);
    if (child) return child;
  }
}

function remove(blocks: Block[], id: number): Block[] {
  return blocks.filter(b => b.id !== id).map(b => ({ ...b, yes: remove(b.yes, id), no: remove(b.no, id) }));
}

function insert(blocks: Block[], b: Block, target: Target): Block[] {
  if (target.parent !== undefined) return blocks.map(item => {
    if (item.id === target.parent && target.branch) return { ...item, [target.branch]: insert(item[target.branch], b, {section: target.section, before: target.before}) };
    return { ...item, yes: insert(item.yes, b, target), no: insert(item.no, b, target) };
  });
  const index = blocks.findIndex(item => item.id === target.before);
  return index < 0 ? [...blocks, b] : [...blocks.slice(0, index), b, ...blocks.slice(index)];
}

export function BlockEditor({ disabled, onGenerate }: { disabled: boolean; onGenerate(code: string, run: boolean): void }) {
  const [program, setProgram] = useState(initial);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [picker, setPicker] = useState<Kind>('digital');
  const [notice, setNotice] = useState('');
  const move = (item: Drag, target: Target) => {
    const existing = typeof item === 'number' ? find(program.setup, item) ?? find(program.loop, item) : undefined;
    if (existing && (target.before === item || (target.parent !== undefined && find([existing], target.parent)))) return;
    const b = existing ?? (typeof item === 'string' ? make(item, item === 'check' ? 2 : item === 'pwm' ? 9 : 13) : undefined);
    if (!b) return;
    setProgram(prev => {
      const next = typeof item === 'number' ? { setup: remove(prev.setup, item), loop: remove(prev.loop, item) } : { ...prev };
      next[target.section] = insert(next[target.section], b, target);
      return next;
    });
    setDrag(null);
    setNotice('');
  };
  const change = (id: number, update: Partial<Block>) => {
    const apply = (items: Block[]): Block[] => items.map(b => b.id === id ? { ...b, ...update } : { ...b, yes: apply(b.yes), no: apply(b.no) });
    setProgram(p => ({ setup: apply(p.setup), loop: apply(p.loop) }));
  };
  const generate = (run: boolean) => {
    const code = `void setup() {\n${cpp(program.setup, 1)}}\n\nvoid loop() {\n${cpp(program.loop, 1)}}\n`;
    onGenerate(code, run);
    setNotice('已生成 Arduino 代码');
  };
  const list = (items: Block[], target: Target) => {
    const slot = (before?: number) => <button type="button" className="blocks-slot" onDragOver={e => e.preventDefault()} onDrop={e => {
      e.preventDefault(); e.stopPropagation(); if (drag !== null) move(drag, { ...target, before });
    }} onClick={() => move(drag ?? picker, { ...target, before })}>{before === undefined ? '放到这里 / 添加' : '＋'}</button>;
    return <div>{items.map(b => <div key={b.id}>{slot(b.id)}<div className={`blocks-piece blocks-${b.kind}`}>
      <div className="blocks-row">
        <button type="button" draggable onDragStart={e => { e.dataTransfer.setData('text/plain', String(b.id)); setDrag(b.id); }} onDragEnd={() => setDrag(null)} onClick={() => setDrag(b.id)} aria-pressed={drag === b.id} aria-label="选择积木并点目标位置，或拖动积木">⠿</button>
        <strong>{labels[b.kind]}</strong>
        {b.kind !== 'wait' && <select aria-label="引脚" value={b.pin} onChange={e => change(b.id, { pin: Number(e.target.value) })}>{(b.kind === 'pwm' ? pwm : pins).map(p => <option key={p} value={p}>D{p}</option>)}</select>}
        {b.kind === 'mode' && <select aria-label="模式" value={b.value} onChange={e => change(b.id, { value: e.target.value })}><option value="OUTPUT">输出</option><option value="INPUT">输入</option><option value="INPUT_PULLUP">上拉输入</option></select>}
        {b.kind === 'digital' && <select aria-label="电平" value={b.value} onChange={e => change(b.id, { value: e.target.value })}><option value="HIGH">高电平</option><option value="LOW">低电平</option></select>}
        {(b.kind === 'wait' || b.kind === 'pwm') && <><input aria-label={b.kind === 'wait' ? '等待毫秒数' : 'PWM 数值'} type="number" min="0" max={b.kind === 'pwm' ? 255 : 60000} value={b.value} onChange={e => change(b.id, { value: String(Math.max(0, Math.min(b.kind === 'pwm' ? 255 : 60000, Math.trunc(Number(e.target.value))))) })} />{b.kind === 'wait' && '毫秒'}</>}
        <button type="button" aria-label="删除积木" onClick={() => { setDrag(null); setProgram(p => ({ setup: remove(p.setup,b.id), loop: remove(p.loop,b.id) })); }}>×</button>
      </div>
      {b.kind === 'check' && <div className="blocks-branch">那么{list(b.yes, { ...target, parent:b.id, branch:'yes' })}否则{list(b.no, { ...target, parent:b.id, branch:'no' })}</div>}
    </div></div>)}{slot()}</div>;
  };
  return <div className="blocks-workshop">
    <p>从工具栏拖入积木，或点选类型后按放置按钮。点 ⠿ 再点目标位置可移动积木，电脑也可拖动。初始示例是 D13 闪烁，生成后会替换当前编辑器中的代码。</p>
    <div className="blocks-palette">{(Object.keys(labels) as Kind[]).map(k => <button type="button" key={k} aria-pressed={picker === k && drag === null} draggable onClick={() => { setPicker(k); setDrag(null); }} onDragStart={e => { e.dataTransfer.setData('text/plain', k); setDrag(k); }} onDragEnd={() => setDrag(null)}>{labels[k]}</button>)}</div>
    <section className="blocks-stack"><strong>当 Arduino 启动</strong>{list(program.setup, {section:'setup'})}</section>
    <section className="blocks-stack"><strong>重复执行</strong>{list(program.loop, {section:'loop'})}</section>
    <div className="blocks-row"><button type="button" disabled={disabled} onClick={() => generate(false)}>生成 Arduino 代码</button><button type="button" disabled={disabled} onClick={() => generate(true)}>生成并运行电路</button><span role="status">{notice}</span></div>
  </div>;
}
